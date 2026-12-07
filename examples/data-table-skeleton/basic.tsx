import { DataTableSkeleton } from "@grasp-os/ui/components/data-table-skeleton";

// Reports while the table's own code and rows are on their way: its head as it will stand, sorted
// by the last edit, over a page of five rows, the owner waiting in a person's shape.
export default function DataTableSkeletonBasic() {
  return (
    <DataTableSkeleton
      aria-label="Reports"
      columns={[
        { id: "name", header: "Report", sortable: true },
        { id: "owner", header: "Owner", skeleton: "person", sortable: true },
        { id: "edited", header: "Last edited", sortable: true },
        { id: "pages", header: "Pages", align: "end", sortable: true },
      ]}
      defaultSort={{ key: "edited", order: "descending" }}
      pageSize={5}
      unit={{ one: "report", other: "reports" }}
    />
  );
}
