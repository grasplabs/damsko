import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { openExample } from "./example.ts";

/** What stands in the script example: the skeleton, the table loading, the table with its rows. */
type Stage = "skeleton" | "loading" | "rows";

const show = async (page: Page, stage: Stage) => {
  await page.evaluate((next) => {
    window.dataTableSkeletonScript?.show(next);
  }, stage);
};

/**
 * Every box in the head, and each row's height, from the table's own top (the example stands in the
 * middle of its stage, which a table that grows a row of pages moves).
 */
const shape = async (page: Page) =>
  await page.locator("[data-site-example] table").evaluate((table) => {
    const { top } = table.getBoundingClientRect();
    const { left } = table.getBoundingClientRect();
    const boxOf = (element: Element) => {
      const box = element.getBoundingClientRect();
      return [box.left - left, box.top - top, box.width, box.height]
        .map((value) => value.toFixed(1))
        .join(" ");
    };
    return {
      head: [...table.querySelectorAll("thead *")].map(boxOf),
      sorts: [...table.querySelectorAll("thead th")].map(
        (head) => head.getAttribute("aria-sort") ?? ""
      ),
      rows: [...table.querySelectorAll("tbody tr")].map((row) =>
        row.getBoundingClientRect().height.toFixed(1)
      ),
    };
  });

test("the table loading in the skeleton's place stands exactly where it stood, its sort shown alike", async ({
  page,
}) => {
  await openExample(page, "data-table-skeleton", "script");
  const table = page.locator("[data-site-example] table");
  await expect(table.locator("tbody tr")).toHaveCount(5);
  const waiting = await shape(page);
  expect(waiting.sorts).toStrictEqual(["ascending", "", ""]);
  await show(page, "loading");
  // The table's own head: its sort buttons take focus, as the skeleton's never do.
  await table.getByRole("button", { name: /^Report/u }).focus();
  await expect(table.getByRole("button", { name: /^Report/u })).toBeFocused();
  expect(await shape(page)).toStrictEqual(waiting);
});

test("when the rows come, the head and each row keep their height", async ({
  page,
}) => {
  await openExample(page, "data-table-skeleton", "script");
  const table = page.locator("[data-site-example] table");
  await expect(table.locator("tbody tr")).toHaveCount(5);
  const waiting = await shape(page);
  await show(page, "rows");
  await expect(table.getByRole("rowheader").first()).toHaveText(/\w/u);
  const loaded = await shape(page);
  expect(loaded.rows).toStrictEqual(waiting.rows);
  expect(loaded.head.at(0)?.split(" ")[3]).toBe(
    waiting.head.at(0)?.split(" ")[3]
  );
});

test("nothing in the skeleton takes focus, and it says the rows are loading", async ({
  page,
}) => {
  await openExample(page, "data-table-skeleton", "basic");
  const root = page.locator("[data-slot=data-table]");
  await expect(root).toHaveAttribute("aria-busy", "true");
  await expect(root.locator("output")).toHaveText("Loading reports");
  const sort = root.locator("thead th button").first();
  await expect(sort).toBeAttached();
  await sort.evaluate((button: HTMLElement) => {
    button.focus();
  });
  await expect(sort).not.toBeFocused();
});
