// Page numbers for the pagination row: first, last, the current page and its neighbours, "gap" where pages are
// skipped ("1 2 3 … 7"). Pure so it is easy to reason about.
export function pageItems(page: number, pageCount: number): Array<number | 'gap'> {
  if (pageCount < 1) return [];
  page = Math.min(Math.max(page, 1), pageCount);
  const wanted = new Set<number>([1, pageCount, page - 1, page, page + 1]);
  // Near the start or the end show three numbers, like "1 2 3 … 7"
  if (page <= 2) wanted.add(3);
  if (page >= pageCount - 1) wanted.add(pageCount - 2);
  const pages = [...wanted].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const items: Array<number | 'gap'> = [];
  let previous = 0;
  for (const n of pages) {
    if (n - previous === 2) items.push(previous + 1);
    else if (n - previous > 2) items.push('gap');
    items.push(n);
    previous = n;
  }
  return items;
}
