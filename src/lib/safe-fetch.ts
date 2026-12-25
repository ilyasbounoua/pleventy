import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";

const MAX_BYTES = 2_000_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(address, prefix, "ipv4");
}
blocked.addSubnet("2001::", 23, "ipv6");
blocked.addSubnet("2001:db8::", 32, "ipv6");
blocked.addSubnet("2002::", 16, "ipv6");

const publicIpv6 = new BlockList();
publicIpv6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string) {
  const version = isIP(address);
  if (version === 4) return !blocked.check(address, "ipv4");
  if (version === 6) {
    return publicIpv6.check(address, "ipv6") && !blocked.check(address, "ipv6");
  }
  return false;
}

export function parsePublicUrl(value: string): URL | null {
  if (value.length > 2_000 || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) return null;
  if (url.port || url.username || url.password) return null;
  url.hash = "";
  return url;
}

async function resolvePublic(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [{ address: host, family: isIP(host) }]
    : await lookup(host, { all: true });
  if (
    addresses.length === 0 ||
    !addresses.every(({ address }) => isPublicAddress(address))
  ) {
    throw new Error("address not allowed");
  }
  return addresses[0];
}

type Response = { status: number; location: string | null; body: string };

async function request(url: URL, signal: AbortSignal): Promise<Response> {
  const target = await resolvePublic(url.hostname);
  signal.throwIfAborted();
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const outgoing = client.get(
      url,
      {
        signal,
        agent: false,
        headers: {
          accept: "text/html",
          "accept-encoding": "identity",
          "user-agent": "Pleventy/0.1 (event link preview)",
        },
        lookup: (_host, options, callback) =>
          options.all
            ? callback(null, [target])
            : callback(null, target.address, target.family),
      },
      (incoming) => {
        const status = incoming.statusCode ?? 0;
        const location = incoming.headers.location ?? null;
        const isHtml = /html/i.test(incoming.headers["content-type"] ?? "");
        if (status !== 200 || !isHtml) {
          incoming.destroy();
          resolve({ status, location, body: "" });
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        incoming.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            incoming.destroy(new Error("page too large"));
            return;
          }
          chunks.push(chunk);
        });
        incoming.on("error", reject);
        incoming.on("end", () =>
          resolve({
            status,
            location,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    outgoing.on("error", reject);
  });
}

const READABLE_BY_PEOPLE_ONLY = [401, 403, 429];

export async function fetchPage(value: string): Promise<string | null> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    let url = parsePublicUrl(value);
    for (let hop = 0; url && hop <= MAX_REDIRECTS; hop++) {
      const { status, location, body } = await request(url, signal);
      if (status >= 300 && status < 400 && location) {
        url = parsePublicUrl(new URL(location, url).href);
        continue;
      }
      return status === 200 || READABLE_BY_PEOPLE_ONLY.includes(status)
        ? body
        : null;
    }
    return null;
  } catch {
    return null;
  }
}
