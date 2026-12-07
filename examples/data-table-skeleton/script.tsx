// A skeleton a spec drives (tests/data-table-skeleton.spec.ts): reports waiting as a page's pending
// state draws them, and `window.dataTableSkeletonScript` to put the table in its place, first
// loading and then with its rows, so a spec can see what stays where it stood.
"use client";

import { DataTable } from "@grasp-os/ui/components/data-table";
import type { DataTableColumn } from "@grasp-os/ui/components/data-table";
import { DataTableSkeleton } from "@grasp-os/ui/components/data-table-skeleton";
import { useEffect, useState } from "react";

import { reports } from "../data-table/reports";
import type { Report } from "../data-table/reports";

declare global {
  interface Window {
    dataTableSkeletonScript?: { show: (stage: Stage) => void };
  }
}

/** What stands: the skeleton, the table while its rows load, or the table with its rows. */
type Stage = "skeleton" | "loading" | "rows";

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
  useEffect(() => {
    window.dataTableSkeletonScript = { show: setStage };
    return () => {
      delete window.dataTableSkeletonScript;
    };
  }, []);
  return stage === "skeleton" ? (
    <DataTableSkeleton {...shared} columns={columns} />
  ) : (
    <DataTable
      {...shared}
      columns={columns}
      rows={stage === "rows" ? reports : []}
      getRowId={(report) => report.id}
      loading={stage === "loading"}
    />
  );
}
