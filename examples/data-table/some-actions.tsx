import { DataTable } from "@grasp-os/ui/components/data-table";

import { reports } from "./reports";

const mine = "Amara Okafor";

// Row actions for some rows only: a report can be renamed or archived by its owner, so the rows of
// another owner's reports have nothing to open at their end, their cell left empty.
export default function DataTableSomeActions() {
  return (
    <DataTable
      aria-label="Reports"
      rows={reports.slice(0, 4)}
      getRowId={(report) => report.id}
      unit={{ one: "report", other: "reports" }}
      columns={[
        { id: "name", header: "Report", value: (report) => report.name },
        { id: "owner", header: "Owner", value: (report) => report.owner },
      ]}
      rowActions={(report) =>
        report.owner === mine
          ? [
              { label: "Rename", onSelect: () => undefined },
              { label: "Archive", onSelect: () => undefined },
            ]
          : []
      }
    />
  );
}
