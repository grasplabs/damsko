// A skeleton a spec drives (tests/data-table-skeleton.spec.ts): reports waiting as a page's pending
// state draws them, and `window.dataTableSkeletonScript` to put the table in its place, first
// loading and then with its rows, and to set what both are given (a checkbox's column, row
// actions, a density), so a spec can see what stays where it stood.
"use client";

import { DataTable } from "@grasp-os/ui/components/data-table";
import type {
  DataTableColumn,
  DataTableRowAction,
} from "@grasp-os/ui/components/data-table";
import { DataTableSkeleton } from "@grasp-os/ui/components/data-table-skeleton";
import type { TableDensity } from "@grasp-os/ui/components/table";
import { useEffect, useState } from "react";

import { reports } from "../data-table/reports";
import type { Report } from "../data-table/reports";

/** What stands: the skeleton, the table while its rows load, or the table with its rows. */
type Stage = "skeleton" | "loading" | "rows";

/** What the skeleton and the table are both given. */
interface Setup {
  selectable?: boolean;
  rowActions?: boolean;
  density?: TableDensity;
}

declare global {
  interface Window {
    dataTableSkeletonScript?: {
      show: (stage: Stage) => void;
      set: (setup: Setup) => void;
    };
  }
}

const columns: DataTableColumn<Report>[] = [
  {
    id: "name",
    header: "Report",
    value: (report) => report.name,
    sortable: true,
  },
  {
    id: "owner",
    header: "Owner",
    value: (report) => report.owner,
    sortable: true,
  },
  {
    id: "edited",
    header: "Last edited",
    value: (report) => report.edited,
  },
  {
    id: "pages",
    header: "Pages",
    value: (report) => report.pages,
    align: "end",
  },
];

const shared = {
  "aria-label": "Reports",
  defaultSort: { key: "name", order: "ascending" },
  pageSize: 5,
  unit: { one: "report", other: "reports" },
} as const;

const open = (): DataTableRowAction[] => [
  { label: "Open", onSelect: () => undefined },
];

export default function DataTableSkeletonScript() {
  const [stage, setStage] = useState<Stage>("skeleton");
  const [setup, setSetup] = useState<Setup>({});
  useEffect(() => {
    window.dataTableSkeletonScript = { show: setStage, set: setSetup };
    return () => {
      delete window.dataTableSkeletonScript;
    };
  }, []);
  const rowActions = setup.rowActions === true ? open : undefined;
  return stage === "skeleton" ? (
    <DataTableSkeleton
      {...shared}
      columns={columns}
      density={setup.density}
      selectable={setup.selectable}
      rowActions={rowActions}
    />
  ) : (
    <DataTable
      {...shared}
      columns={columns}
      density={setup.density}
      selectable={setup.selectable}
      rowActions={rowActions}
      rows={stage === "rows" ? reports : []}
      getRowId={(report) => report.id}
      loading={stage === "loading"}
    />
  );
}
