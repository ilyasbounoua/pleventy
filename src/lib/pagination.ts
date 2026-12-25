export type PageItem =
  | { type: "page"; page: number }
  | { type: "gap"; after: number };

export function pageItems(current: number, count: number): PageItem[] {
  const pages = [1, current - 1, current, current + 1, count].filter(
    (page, index, all) =>
      page >= 1 && page <= count && all.indexOf(page) === index,
  );
  return pages.flatMap((page, index): PageItem[] => {
    const previous = pages[index - 1] ?? page - 1;
    return page - previous > 1
      ? [
          { type: "gap", after: previous },
          { type: "page", page },
        ]
      : [{ type: "page", page }];
  });
}
