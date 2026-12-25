import { unsubscribe } from "@/lib/subscribers";

export async function POST(
  _request: Request,
  { params }: RouteContext<"/api/unsubscribe/[token]">,
) {
  await unsubscribe((await params).token);
  return new Response(null, { status: 204 });
}

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/unsubscribe/[token]">,
) {
  const { token } = await params;
  return Response.redirect(
    new URL(`/email/${encodeURIComponent(token)}`, request.url),
  );
}
