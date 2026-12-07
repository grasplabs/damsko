// Row actions a spec drives (tests/data-table.spec.ts): where focus goes after a row's action.
// `window.dataTableActionsScript.set` gives the table its rows (by id), the rows whose reports can
// be renamed, handed over or archived, and whether rows open a page and can be chosen. Handed
// over, a report keeps its row with nothing left to do; archived, it leaves the list.
"use client";

import { DataTable } from "@grasp-os/ui/components/data-table";
import type { DataTableRowAction } from "@grasp-os/ui/components/data-table";
import { useEffect, useState } from "react";

import { reports } from "./reports";
import type { Report } from "./reports";

/** What the table is given. */
interface Setup {
  /** The rows shown, by id. */
  rows: string[];
  /** The rows with actions, by id. */
  owned: string[];
  links?: boolean;
  selectable?: boolean;
}

declare global {
  interface Window {
    dataTableActionsScript?: { set: (setup: Setup) => void };
  }
}

const first: Setup = { rows: ["r1", "r2", "r3", "r4"], owned: ["r1"] };
const rowsOf = (setup: Setup) =>
  reports.filter((report) => setup.rows.includes(report.id));

export default function DataTableActionsScript() {
  const [setup, setSetup] = useState<Setup>(first);
  const [rows, setRows] = useState(() => rowsOf(first));
  const [owned, setOwned] = useState(first.owned);
  useEffect(() => {
    window.dataTableActionsScript = {
      set: (next) => {
        setSetup(next);
        setRows(rowsOf(next));
        setOwned(next.owned);
      },
    };
    return () => {
      delete window.dataTableActionsScript;
    };
  }, []);
  const actionsFor = (report: Report): DataTableRowAction[] =>
    owned.includes(report.id)
      ? [
          { label: "Rename", onSelect: () => undefined },
          {
            label: "Hand over",
            onSelect: () => {
              setOwned((all) => all.filter((id) => id !== report.id));
            },
          },
          {
            label: "Archive",
            onSelect: () => {
              setRows((all) => all.filter((each) => each.id !== report.id));
            },
          },
        ]
      : [];
  return (
    <DataTable
      aria-label="Reports"
      rows={rows}
      getRowId={(report) => report.id}
      unit={{ one: "report", other: "reports" }}
      columns={[
        { id: "name", header: "Report", value: (report) => report.name },
        { id: "owner", header: "Owner", value: (report) => report.owner },
      ]}
      selectable={setup.selectable}
      getRowHref={
        setup.links === true ? (report) => `#report-${report.id}` : undefined
      }
      rowActions={actionsFor}
    />
  );
}
