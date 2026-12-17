const within = (page: number, total: number) => Math.max(0, Math.min(total - 1, page));

/** The open photo and the two beside it: the rest wait, so opening one does not download eight. */
export const loads = (index: number, open: number) => Math.abs(index - open) <= 1;

/** Which photo is in front when the row has been dragged `x` points. */
export const pageAt = (x: number, width: number, total: number) =>
  width > 0 ? within(Math.round(x / width), total) : 0;

export const step = (from: number, by: -1 | 1, total: number) => within(from + by, total);
