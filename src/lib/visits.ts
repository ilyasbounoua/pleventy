export function hideDetails(address: string) {
  const { origin, pathname, searchParams } = new URL(address);
  const place = searchParams.get("place");
  const path = pathname.replace(/\/share\/.+$/, "/share/status");
  const query = place ? `?${new URLSearchParams({ place })}` : "";
  return origin + path + query;
}
