import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { isCategory } from "@/lib/categories";
import { findPlaces } from "@/lib/events";
import { messages, readLang } from "@/lib/i18n";

async function chooseTitle(params: URLSearchParams) {
  const t = messages[readLang(params.get("lang"))];
  const path = params.get("path");
  if (path === "/share") return t.share;
  if (path === "/sources") return t.sources;
  if (path === "/legal") return t.legal;
  const place = params.get("place");
  const category = params.get("categories") ?? "";
  const city = place
    ? ((await findPlaces()).find(({ value }) => value === place)?.label ?? null)
    : null;
  if (isCategory(category))
    return t.categoryTitle(t.categories[category], city);
  return city ? t.cityTagline(city) : t.tagline;
}

export async function GET(request: NextRequest) {
  const title = await chooseTitle(request.nextUrl.searchParams);
  const macaw = await readFile(
    join(process.cwd(), "public/macaw.svg"),
    "base64",
  );
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: "#0f5a3e",
        color: "#fff",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 660 }}>
        <div style={{ fontSize: 76, lineHeight: 1.1 }}>{title}</div>
        <div style={{ marginTop: 40, fontSize: 36, color: "#ffd35a" }}>
          pleventy.vercel.app
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 340,
          height: 340,
          borderRadius: 170,
          background: "#ffd35a",
        }}
      >
        <div
          style={{
            width: 260,
            height: 260,
            backgroundImage: `url(data:image/svg+xml;base64,${macaw})`,
            backgroundSize: "260px 260px",
          }}
        />
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
    },
  );
}
