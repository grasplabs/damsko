// @vitest-environment happy-dom
// A row's actions menu outside a real browser, as a product's component tests run it: the menu
// opens, an action is picked and done, and one that takes its row away leaves the rows after it
// to take focus. The table finds its rows by the body's own row children, not by `tbody.rows`,
// which a test DOM may not have.
//
//   pnpm exec vp test scripts/data-table-row-menu.test.tsx
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";

import { DataTable } from "../src/components/data-table";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

interface Report {
  id: string;
  name: string;
}

const start: Report[] = [
  { id: "r1", name: "Quarterly summary" },
  { id: "r2", name: "Supplier list" },
  { id: "r3", name: "Team survey" },
];

const Reports = ({ done }: { done: string[] }) => {
  const [rows, setRows] = useState(start);
  return (
    <DataTable
      aria-label="Reports"
      rows={rows}
      getRowId={(report) => report.id}
      unit={{ one: "report", other: "reports" }}
      columns={[
        { id: "name", header: "Report", value: (report) => report.name },
      ]}
      rowActions={(report) => [
        {
          label: "Rename",
          onSelect: () => {
            done.push(`Rename ${report.name}`);
          },
        },
        {
          label: "Archive",
          onSelect: () => {
            done.push(`Archive ${report.name}`);
            setRows((all) => all.filter((each) => each.id !== report.id));
          },
        },
      ]}
    />
  );
};

const roots: Root[] = [];

const draw = async (done: string[]) => {
  const page = document.createElement("div");
  document.body.append(page);
  const root = createRoot(page);
  roots.push(root);
  await act(async () => {
    root.render(<Reports done={done} />);
    await Promise.resolve();
  });
  return page;
};

/** Opens the row's menu by its button and picks the action by its words. */
const pick = async (page: HTMLElement, row: string, action: string) => {
  const trigger = page.querySelector<HTMLButtonElement>(
    `button[aria-label="Actions for ${row}"]`
  );
  if (trigger === null) {
    throw new Error(`No menu for ${row}`);
  }
  await act(async () => {
    trigger.focus();
    trigger.click();
    await Promise.resolve();
  });
  const item = [
    ...document.querySelectorAll<HTMLElement>("[role=menuitem]"),
  ].find((each) => each.textContent?.trim() === action);
  if (item === undefined) {
    throw new Error(`No ${action} in the menu for ${row}`);
  }
  await act(async () => {
    item.click();
    await Promise.resolve();
  });
};

const names = (page: HTMLElement) =>
  [...page.querySelectorAll("tbody th")].map((each) => each.textContent);

describe("a row's actions menu in a test DOM", () => {
  afterEach(() => {
    for (const root of roots.splice(0)) {
      act(() => {
        root.unmount();
      });
    }
    document.body.replaceChildren();
  });

  test("opens, and the action picked is done", async () => {
    const done: string[] = [];
    const page = await draw(done);
    await pick(page, "Supplier list", "Rename");
    expect(done).toStrictEqual(["Rename Supplier list"]);
  });

  test("an action that takes its row away is done, and the rows after it stay", async () => {
    const done: string[] = [];
    const page = await draw(done);
    await pick(page, "Supplier list", "Archive");
    expect({ done, names: names(page) }).toStrictEqual({
      done: ["Archive Supplier list"],
      names: ["Quarterly summary", "Team survey"],
    });
  });
});
