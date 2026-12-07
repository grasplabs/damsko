// Data table skeleton: the data table's frame and head, its names and sort mark as the table's, over
// rows of dither where the values will come. Nothing is loaded, so only the sort mark is in the
// accent, as it is in the table's own head.
import type { Pen } from "../pen.ts";

export const draw = (pen: Pen) => {
  const w = 216;
  const head = 24;
  const row = 20;
  const rows = 4;
  const h = head + rows * row;
  const x = 160 - w / 2;
  const y = 90 - h / 2;
  const columns = [x + 14, x + 94, x + 160];
  const widths = [58, 46, 40];
  pen.fill(x, y, w, h, 10, "sheet");
  pen.box(x, y, w, h, 10);
  // The head stands as the table's: its names, and the sort mark on the first column.
  pen.bar(columns[0] ?? 0, y + head / 2, 42, "title");
  pen.chevron((columns[0] ?? 0) + 52, y + head / 2 - 0.5, 3.4, "accent", true);
  pen.bar(columns[1] ?? 0, y + head / 2, 34, "title");
  pen.bar(columns[2] ?? 0, y + head / 2, 28, "title");
  pen.line(x + 4, y + head, x + w - 4, y + head, "pen", 1);
  // The rows wait in dither, the first column's line the longest, as the placeholders stand.
  for (let index = 0; index < rows; index += 1) {
    const ry = y + head + index * row;
    if (index > 0) {
      pen.line(x + 6, ry, x + w - 6, ry, "hair", 1);
    }
    for (const [column, left] of columns.entries()) {
      const full = widths[column] ?? 40;
      pen.dither(
        left,
        ry + row / 2 - 4,
        full * (column === 0 ? 0.8 : 0.6),
        8,
        4,
        7
      );
    }
  }
};
