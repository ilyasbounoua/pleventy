export function createLimiter(max: number, windowMs: number) {
  const uses = new Map<string, number[]>();
  return (key: string, now = Date.now(), record = true) => {
    for (const [name, times] of uses) {
      if (now - times[times.length - 1] >= windowMs) uses.delete(name);
    }
    const recent = (uses.get(key) ?? []).filter(
      (time) => now - time < windowMs,
    );
    if (recent.length >= max) return false;
    if (record) uses.set(key, [...recent, now]);
    return true;
  };
}
