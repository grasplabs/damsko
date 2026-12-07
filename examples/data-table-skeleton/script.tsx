// A skeleton a spec drives (tests/data-table-skeleton.spec.ts): reports waiting as a page's pending
// state draws them, and `window.dataTableSkeletonScript` to put the table in its place, first
// loading and then with its rows, and to set what both are given (a checkbox's column, row
// actions, a hidden column, a density), so a spec can see what stays where it stood.
"use client";

import {
  DataTable,
  columnVisibilityFeature,
} from "@grasp-os/ui/components/data-table";
import type { DataTableColumn } from "@grasp-os/ui/components/data-table";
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
  hidden?: boolean;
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

const columnsFor = (setup: Setup): DataTableColumn<Report>[] => [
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
    hidden: setup.hidden,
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

export default function DataTableSkeletonScript() {
  const [stage, setStage] = useState<Stage>("skeleton");
  const [setup, setSetup] = useState<Setup>({});
  useEffect(() => {
    window.dataTableSkeletonScript = { show: setStage, set: setSetup };
    return () => {
      delete window.dataTableSkeletonScript;
    };
  }, []);
  const columns = columnsFor(setup);
  return stage === "skeleton" ? (
    <DataTableSkeleton
      {...shared}
      columns={columns}
      density={setup.density}
      selectable={setup.selectable}
      rowActions={setup.rowActions}
      columnMenus={setup.hidden}
    />
  ) : (
    <DataTable
      {...shared}
      columns={columns}
      density={setup.density}
      selectable={setup.selectable}
      rowActions={
        setup.rowActions === true
          ? () => [{ label: "Open", onSelect: () => undefined }]
          : undefined
      }
      features={setup.hidden === true ? [columnVisibilityFeature] : undefined}
      rows={stage === "rows" ? reports : []}
      getRowId={(report) => report.id}
      loading={stage === "loading"}
    />
  );
}
