"use client";

import { DataTable } from "@grasp-os/ui/components/data-table";
import { useState } from "react";

import { reports } from "./reports";

const mine = "Amara Okafor";

// Row actions for some rows only: a report can be renamed, handed over or archived by its owner, so
// the rows of another owner's reports have nothing to open at their end, their cell left empty.
// Each row opens its report. Handed over, a report keeps its row with nothing left to do, and focus
// stays on it; archived, it leaves the list, and focus goes on to the next report.
export default function DataTableSomeActions() {
  const [rows, setRows] = useState(reports.slice(0, 4));
  return (
    <DataTable
      aria-label="Reports"
      rows={rows}
      getRowId={(report) => report.id}
      getRowHref={(report) => `#${report.id}`}
      unit={{ one: "report", other: "reports" }}
      columns={[
        { id: "name", header: "Report", value: (report) => report.name },
        { id: "owner", header: "Owner", value: (report) => report.owner },
      ]}
      rowActions={(report) =>
        report.owner === mine
          ? [
              { label: "Rename", onSelect: () => undefined },
              {
                label: "Hand over to Jonas Weber",
                onSelect: () => {
                  setRows((all) =>
                    all.map((each) =>
                      each.id === report.id
                        ? { ...each, owner: "Jonas Weber" }
                        : each
                    )
                  );
                },
              },
              {
                label: "Archive",
                onSelect: () => {
                  setRows((all) => all.filter((each) => each.id !== report.id));
                },
              },
            ]
          : []
      }
    />
  );
}
