import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { openExample } from "./example.ts";

/** What stands in the script example: the skeleton, the table loading, the table with its rows. */
type Stage = "skeleton" | "loading" | "rows";

/** What the skeleton and the table are both given in the script example. */
interface Setup {
  selectable?: boolean;
  rowActions?: boolean;
  density?: "compact" | "default" | "comfortable";
  caption?: boolean;
  height?: boolean;
  person?: boolean;
  hideBelow?: boolean;
  twoSorts?: boolean;
}

/** The heights in boxes `shape` gives. */
const heights = (boxes: string[]) => boxes.map((box) => box.split(" ")[3]);

const show = async (page: Page, stage: Stage) => {
  await page.evaluate((next) => {
    window.dataTableSkeletonScript?.show(next);
  }, stage);
};

/** Gives both what `setup` says, and waits until the skeleton stands with it. */
const set = async (page: Page, setup: Setup) => {
  await page.evaluate((next) => {
    window.dataTableSkeletonScript?.set(next);
  }, setup);
  const table = page.locator("[data-site-example] table");
  // Its four columns, a checkbox's before them and an actions column after them when given.
  await expect(table.locator("thead th")).toHaveCount(
    4 + Number(setup.selectable === true) + Number(setup.rowActions === true)
  );
  await (setup.density === undefined || setup.density === "default"
    ? expect(table).not.toHaveAttribute("data-density")
    : expect(table).toHaveAttribute("data-density", setup.density));
};

/**
 * Where the table stands, from its own top and start (the example stands in the middle of its
 * stage, which a table that grows a bar or a row of pages moves): the box its rows scroll in, its
 * caption's box under it, each head cell's box, where each column's name stands, each sort's mark,
 * and each row's and each cell's box.
 */
const shape = async (page: Page) =>
  await page.locator("[data-site-example] table").evaluate((table) => {
    const { top, left } = table.getBoundingClientRect();
    const scroller = table.closest("[data-slot=table-container]");
    const caption = table
      .closest("[data-site-example]")
      ?.querySelector("[data-slot=table-caption]");
    const boxOf = (box: DOMRect) =>
      [box.left - left, box.top - top, box.width, box.height]
        .map((value) => value.toFixed(1))
        .join(" ");
    const head = table.querySelector("thead");
    const names: string[] = [];
    if (head !== null) {
      const walker = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
      for (
        let node = walker.nextNode();
        node !== null;
        node = walker.nextNode()
      ) {
        const words = node.textContent?.trim() ?? "";
        if (["Report", "Owner", "Last edited", "Pages"].includes(words)) {
          const range = document.createRange();
          range.selectNodeContents(node);
          names.push(`${words} ${boxOf(range.getBoundingClientRect())}`);
        }
      }
    }
    return {
      scroller: scroller ? boxOf(scroller.getBoundingClientRect()) : "",
      caption: caption ? boxOf(caption.getBoundingClientRect()) : "",
      heads: [...table.querySelectorAll("thead th")].map((cell) =>
        boxOf(cell.getBoundingClientRect())
      ),
      names,
      sorts: [...table.querySelectorAll("thead th")].map(
        (cell) => cell.getAttribute("aria-sort") ?? ""
      ),
      rows: [...table.querySelectorAll("tbody tr")].map((row) =>
        boxOf(row.getBoundingClientRect())
      ),
      cells: [...table.querySelectorAll("tbody td, tbody th")].map((cell) =>
        boxOf(cell.getBoundingClientRect())
      ),
    };
  });

for (const [name, setup, sorts] of [
  ["its columns alone", {}, ["ascending"]],
  ["a checkbox's column", { selectable: true }, ["ascending"]],
  ["row actions", { rowActions: true }, ["ascending"]],
  ["compact rows", { density: "compact" }, ["ascending"]],
  ["comfortable rows", { density: "comfortable" }, ["ascending"]],
  ["a caption", { caption: true }, ["ascending"]],
  ["a height its rows scroll in", { height: true }, ["ascending"]],
  ["a person's column", { person: true }, ["ascending"]],
  ["two columns' order", { twoSorts: true }, ["ascending", "descending"]],
] as const) {
  test(`given ${name}, the table loading in the skeleton's place stands exactly where it stood, its sort shown alike`, async ({
    page,
  }) => {
    await openExample(page, "data-table-skeleton", "script");
    await set(page, setup);
    const table = page.locator("[data-site-example] table");
    await expect(table.locator("tbody tr")).toHaveCount(5);
    const waiting = await shape(page);
    expect(waiting.sorts.filter((sort) => sort !== "")).toStrictEqual(sorts);
    expect(waiting.names.map((each) => each.split(" ")[0])).toStrictEqual([
      "Report",
      "Owner",
      "Last",
      "Pages",
    ]);
    await show(page, "loading");
    // The table's own head: its sort buttons take focus, as the skeleton's never do.
    await table.getByRole("button", { name: /^Report/u }).focus();
    await expect(table.getByRole("button", { name: /^Report/u })).toBeFocused();
    expect(await shape(page)).toStrictEqual(waiting);
  });
}

test("given a column that goes when narrow, on a narrow screen the table loading in the skeleton's place stands exactly where it stood", async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await openExample(page, "data-table-skeleton", "script");
  await set(page, { hideBelow: true });
  const table = page.locator("[data-site-example] table");
  await expect(table.locator("tbody tr")).toHaveCount(5);
  // The table is narrower than `md`: Last edited is gone, its head and its cells.
  await expect(
    table.locator("thead th", { hasText: "Last edited" })
  ).toBeHidden();
  const waiting = await shape(page);
  await show(page, "loading");
  await expect(table.getByRole("button", { name: /^Report/u })).toBeVisible();
  await expect(
    table.locator("thead th", { hasText: "Last edited" })
  ).toBeHidden();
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
  expect(heights(loaded.rows)).toStrictEqual(heights(waiting.rows));
  expect(heights(loaded.heads)).toStrictEqual(heights(waiting.heads));
});

test("a screen reader meets the skeleton's region and its status alone, in the browser's accessibility tree", async ({
  page,
}) => {
  await openExample(page, "data-table-skeleton", "basic");
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");

  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  // What a screen reader meets from the region down: each role with its name, and the words.
  const met: string[] = [];
  const meet = (id: string) => {
    const node = byId.get(id);
    if (node === undefined) {
      return;
    }
    const role = String(node.role?.value ?? "");
    if (!node.ignored && role !== "InlineTextBox") {
      met.push(`${role} ${String(node.name?.value ?? "")}`.trim());
    }
    for (const child of node.childIds ?? []) {
      meet(child);
    }
  };
  const region = nodes.find(
    (node) => node.role?.value === "region" && node.name?.value === "Reports"
  );
  meet(region?.nodeId ?? "");
  // No table, head or cell under it: the table waits there, out of reach.
  expect(met).toStrictEqual([
    "region Reports",
    "status",
    "StaticText Loading reports",
  ]);
});

test("nothing in the skeleton is reached by the keyboard", async ({ page }) => {
  await openExample(page, "data-table-skeleton", "basic");
  await page.keyboard.press("Tab");
  expect(
    await page
      .getByRole("region", { name: "Reports" })
      .evaluate((element) => element.contains(document.activeElement))
  ).toBe(false);
});
