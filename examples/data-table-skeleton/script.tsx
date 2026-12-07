// A skeleton a spec drives (tests/data-table-skeleton.spec.ts): reports waiting as a page's pending
// state draws them, and `window.dataTableSkeletonScript` to put the table in its place, first
// loading and then with its rows, and to set what both are given (a checkbox's column, row
// actions, a density, a caption, a height, a person's column, a column that goes when narrow, two
// columns' order), so a spec can see what stays where it stood.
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
  caption?: boolean;
  height?: boolean;
  /** The owner's column waits as a person's cell. */
  person?: boolean;
  /** Last edited goes when the table is narrower than `md`. */
  hideBelow?: boolean;
  /** In order by owner, then by name. */
  twoSorts?: boolean;
}

declare global {
  interface Window {
    dataTableSkeletonScript?: {
      show: (stage: Stage) => void;
      set: (setup: Setup) => void;
    };
  }
}

const columnsOf = (setup: Setup): DataTableColumn<Report>[] => [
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
    ...(setup.person === true && { skeleton: "person" as const }),
  },
  {
    id: "edited",
    header: "Last edited",
    value: (report) => report.edited,
    ...(setup.hideBelow === true && { hideBelow: "md" as const }),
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
  pageSize: 5,
  unit: { one: "report", other: "reports" },
} as const;

const sortOf = (setup: Setup) =>
  setup.twoSorts === true
    ? ([
        { key: "owner", order: "descending" },
        { key: "name", order: "ascending" },
      ] as const)
    : ({ key: "name", order: "ascending" } as const);

const open = (report: Report): DataTableRowAction[] => [
  { label: `Open ${report.name}`, onSelect: () => undefined },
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
  const both = {
    ...shared,
    columns: columnsOf(setup),
    defaultSort: sortOf(setup),
    density: setup.density,
    selectable: setup.selectable,
    rowActions: setup.rowActions === true ? open : undefined,
    caption: setup.caption === true ? "Reports edited this month." : undefined,
    height: setup.height === true ? "12rem" : undefined,
  };
  return stage === "skeleton" ? (
    <DataTableSkeleton {...both} />
  ) : (
    <DataTable
      {...both}
      rows={stage === "rows" ? reports : []}
      getRowId={(report) => report.id}
      loading={stage === "loading"}
    />
  );
}
