// Row actions a spec drives (tests/data-table.spec.ts): where focus goes after a row's action.
// `window.dataTableActionsScript.set` gives the table its rows (by id), the rows whose reports have
// actions, and whether rows open a page, can be chosen, are searched, sort, open a detail with a
// checkbox of its own and scroll in a box of their own. Renamed, a report changes nothing; handed
// over, it keeps its row with nothing left to do; archived, it leaves the list; deleted, it asks
// first in the table's Alert dialog, and a yes takes it from the list; a note is written in the
// field under the table, which the action gives focus to itself; "Note after asking" asks first,
// then tries the same.
"use client";

import { Checkbox } from "@grasp-os/ui/components/checkbox";
import {
  DataTable,
  rowExpandingFeature,
} from "@grasp-os/ui/components/data-table";
import type { DataTableRowAction } from "@grasp-os/ui/components/data-table";
import { Input } from "@grasp-os/ui/components/input";
import { useEffect, useRef, useState } from "react";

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
  searchable?: boolean;
  /** The tallest the table grows: past it, its rows scroll in its box. */
  height?: string;
  /** The report column sorts. */
  sortable?: boolean;
  /** Each row opens a detail with a checkbox of its own. */
  detail?: boolean;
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
  const note = useRef<HTMLInputElement>(null);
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
          {
            label: "Delete",
            confirm: {
              title: `Delete ${report.name}?`,
              description: "It goes for good.",
            },
            onSelect: () => {
              setRows((all) => all.filter((each) => each.id !== report.id));
            },
          },
          {
            label: "Note after asking",
            confirm: {
              title: `Write a note on ${report.name}?`,
              description: "The note's field under the table takes it.",
            },
            onSelect: () => {
              note.current?.focus();
            },
          },
          {
            label: "Write a note",
            onSelect: () => {
              // The table is drawn again, and the note's field has focus.
              setRows((all) => [...all]);
              note.current?.focus();
            },
          },
        ]
      : [];
  return (
    <>
      <DataTable
        // Its features are set as it is first drawn: a detail draws it anew.
        key={setup.detail === true ? "detail" : "plain"}
        aria-label="Reports"
        rows={rows}
        getRowId={(report) => report.id}
        unit={{ one: "report", other: "reports" }}
        columns={[
          {
            id: "name",
            header: "Report",
            value: (report) => report.name,
            sortable: setup.sortable,
          },
          { id: "owner", header: "Owner", value: (report) => report.owner },
        ]}
        selectable={setup.selectable}
        searchable={setup.searchable}
        height={setup.height}
        getRowHref={
          setup.links === true ? (report) => `#report-${report.id}` : undefined
        }
        rowActions={actionsFor}
        // The chosen rows' one action asks first, then tries to give the note's field focus.
        actions={[
          {
            label: "Note after asking",
            severity: "grave",
            confirm: {
              title: "Write a note on these reports?",
              description: "The note's field under the table takes it.",
            },
            run: () => {
              note.current?.focus();
              return undefined;
            },
          },
        ]}
        features={setup.detail === true ? [rowExpandingFeature] : undefined}
        renderDetailPanel={
          setup.detail === true
            ? (report) => <Checkbox aria-label={`Pin ${report.name}`} />
            : undefined
        }
      />
      <Input ref={note} aria-label="Note" />
    </>
  );
}
