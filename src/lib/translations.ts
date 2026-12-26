export type Text = { title: string; summary: string | null };

export function readTranslations(
  originals: Text[],
  answer: { events?: unknown },
): Text[] | null {
  const { events } = answer;
  if (!Array.isArray(events) || events.length !== originals.length) return null;
  const isUsable = events.every(
    ({ title, summary }, index) =>
      typeof title === "string" &&
      typeof summary === "string" &&
      title.trim() !== "" &&
      title.length <= originals[index].title.length * 3 + 20 &&
      summary.length <= (originals[index].summary?.length ?? 0) * 3 + 20 &&
      (originals[index].summary === null || summary.trim() !== ""),
  );
  if (!isUsable) return null;
  return events.map(({ title, summary }, index) => ({
    title: title.trim(),
    summary: originals[index].summary === null ? null : summary.trim(),
  }));
}
