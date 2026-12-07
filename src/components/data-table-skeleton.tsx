// DataTableSkeleton: a data table while its rows load, in StyleX, with no table library under it.
// A page that waits for the table's own code (a route's pending state) draws the whole of it here:
// its head's names over a page of placeholder rows, as the table will stand while it loads. Its
// columns are the table's own (DataTableColumn is built on DataTableSkeletonColumn), and so are its
// `defaultSort`, `density`, `pageSize`, `selectable` and whether rows have actions: a page hands
// both the same. The table's bar (search, filters, View, export) is the page's to place. Nothing in
// it can be pressed or reached until the table is there (`inert`). DataTableSkeletonRows is its
// rows alone, which DataTable draws while it is `loading`.
//
//   <DataTableSkeleton
//     aria-label="Members"
//     columns={[
//       { id: "name", header: "Name", skeleton: "person", sortable: true },
//       { id: "role", header: "Role", align: "end" },
//     ]}
//     defaultSort={{ key: "name", order: "ascending" }}
//     pageSize={20}
//     unit={{ one: "person", other: "people" }}
//   />
"use client";

import * as stylex from "@stylexjs/stylex";
import type { MouseEvent } from "react";

import { useI18n } from "../lib/i18n";
import { EllipsisIcon, Icon } from "../lib/icons";
import { visuallyHidden } from "../lib/styles";
import { media, size, space } from "../lib/tokens.stylex";
import type { LayoutStyle } from "../lib/utils";
import { skeletonVars } from "../lib/vars.stylex";
import { Button } from "./button";
import { Skeleton } from "./skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import type { TableDensity, TablePin } from "./table";

/**
 * What a column is and how it stands, before any row is there: the fields of DataTableColumn that
 * shape the table's head and rows, so the skeleton and the table read the same ones.
 */
export interface DataTableSkeletonColumn {
  /** A short, unique name for the column in code ("pages"). */
  id: string;
  /** The column's name in its head, short and in sentence case ("Last edited"). */
  header: string;
  /** `end` for figures, so they line up. @default "start" */
  align?: "start" | "end";
  /** Its name can be pressed to sort the rows by it, and again to turn the order over. @default false */
  sortable?: boolean;
  /**
   * Its shape while the rows load: `person` waits as a person's cell does, a picture's circle and
   * two lines (a name and its email), so the row stands as tall as it will.
   * @default "line"
   */
  skeleton?: "line" | "person";
  /**
   * It starts hidden: in the table with `columnVisibilityFeature` (the View menu shows it), in the
   * skeleton left out. Never the first column.
   * @default false
   */
  hidden?: boolean;
  /**
   * It goes when the table's own box is narrower than the `sm` (40rem) or `md` (48rem) breakpoint,
   * its head and its cells. Never the column a fact lives in alone, and never the first column.
   */
  hideBelow?: "sm" | "md";
}

/** The order the rows stand in. */
export interface DataTableSort {
  /** The column's `id`. */
  key: string;
  /** Low to high, or high to low. */
  order: "ascending" | "descending";
}

const COARSE = media.pointerCoarse;

const styles = stylex.create({
  // A column's menu after its name, where DataTable draws it.
  after: {
    display: "inline-flex",
    alignItems: "center",
    verticalAlign: "middle",
    marginInlineStart: { default: space[1], [COARSE]: space[3] },
    position: { default: null, [COARSE]: "relative" },
    zIndex: { default: null, [COARSE]: 1 },
    marginInlineEnd: { default: null, [COARSE]: space[1] },
  },
  // The table's box, as DataTable's.
  root: { display: "grid", gap: space[3], width: "100%", minWidth: 0 },
  hold: { minWidth: 0 },
  // A row's checkbox, as wide and tall as DataTable's: its reach less the cell's padding, a line
  // of the table's text tall.
  pick: {
    display: "block",
    width: `calc(${size.tapTarget} - ${space.tableCellInline})`,
    height: size.tableTextLine,
  },
  // A placeholder's line, a line tall, the lead longer than the rest, on its column's side.
  waiting: {
    display: "block",
    height: size.tableTextLine,
    width: "60%",
    overflow: "hidden",
  },
  waitingLead: { width: "80%" },
  waitingEnd: { marginInlineStart: "auto" },
  // A person's cell while loading: a picture's circle and two lines, a line of the text tall each.
  person: { display: "flex", alignItems: "center", gap: space[2], minWidth: 0 },
  personLines: { display: "grid", minWidth: 0 },
  personLine: {
    display: "flex",
    alignItems: "center",
    height: size.tableTextLine,
  },
  // The picture's circle, an sm avatar's, which its Skeleton fills.
  personPicture: {
    [skeletonVars.size]: "100%",
    display: "flex",
    flexShrink: 0,
    width: size.avatarSm,
    height: size.avatarSm,
  },
  personName: { width: "8rem" },
  personDetail: { width: "11rem", maxWidth: "100%" },
});

/** One column's placeholder: a person's shape, or a line on its column's side. */
const Waiting = ({
  column,
  lead,
}: {
  column: DataTableSkeletonColumn;
  lead: boolean;
}) =>
  column.skeleton === "person" ? (
    <span aria-hidden="true" {...stylex.props(styles.person)}>
      <span {...stylex.props(styles.personPicture)}>
        <Skeleton variant="circular" />
      </span>
      <span {...stylex.props(styles.personLines)}>
        <span {...stylex.props(styles.personLine, styles.personName)}>
          <Skeleton />
        </span>
        <span {...stylex.props(styles.personLine, styles.personDetail)}>
          <Skeleton />
        </span>
      </span>
    </span>
  ) : (
    <span
      {...stylex.props(
        styles.waiting,
        lead && styles.waitingLead,
        column.align === "end" && styles.waitingEnd
      )}
    >
      <Skeleton />
    </span>
  );

// The checkbox's column where the table lays itself out: a width it cannot fit, so it is as narrow
// as its box, as DataTable's.
const NARROW = 1;

/** Every prop DataTableSkeletonRows takes. */
export interface DataTableSkeletonRowsProps {
  /** The columns shown, in order. */
  columns: readonly DataTableSkeletonColumn[];
  /** How many rows stand. */
  count: number;
  /** A checkbox's column first, as the table's rows have with `selectable`. @default false */
  selectable?: boolean;
  /** An actions column last, as the table's rows have with `rowActions`. @default false */
  rowActions?: boolean;
  /** Where the table holds a column in place (its pinning), the place it is held at. */
  pinOf?: (column: string) => TablePin | undefined;
  /** Where the table holds its checkbox's column in place. */
  selectPin?: TablePin;
}

/**
 * Placeholder rows, each a row's height, in the rows' place: a person's shape, or a line on its
 * column's side, under each column. DataTable draws them while it is `loading`.
 */
export const DataTableSkeletonRows = ({
  columns,
  count,
  selectable = false,
  rowActions = false,
  pinOf,
  selectPin,
}: DataTableSkeletonRowsProps) =>
  Array.from({ length: count }, (_, index) => (
    <TableRow key={`waiting-${String(index)}`}>
      {selectable && (
        <TableCell pin={selectPin}>
          <span {...stylex.props(styles.pick)} />
        </TableCell>
      )}
      {columns.map((column, at) => (
        <TableCell
          key={column.id}
          pin={pinOf?.(column.id)}
          align={column.align}
          hideBelow={column.hideBelow}
        >
          <Waiting column={column} lead={at === 0} />
        </TableCell>
      ))}
      {rowActions && <TableCell align="end" />}
    </TableRow>
  ));

/**
 * A sortable column's name is the sort's button, as the table's is, so its head stands as it will;
 * until the table is there, it sorts nothing (and the skeleton is inert, so it is never pressed).
 */
const sortsNothing = (event: MouseEvent<HTMLButtonElement>) => {
  event.preventDefault();
};

/** Every prop a DataTableSkeleton takes: the table's own, as the page hands the table. */
export interface DataTableSkeletonProps {
  /** The table's name, as the table's own. */
  "aria-label": string;
  /** The table's columns, in order: their names, sides and shapes while waiting. */
  columns: readonly DataTableSkeletonColumn[];
  /** The order the table starts in, as the table's own: its columns' heads show it. */
  defaultSort?: DataTableSort | readonly DataTableSort[];
  /** How much room a row has, as the table's own. @default "default" */
  density?: TableDensity;
  /** How many rows a page of the table holds: as many placeholders stand. @default 5 */
  pageSize?: number;
  /** What a row is called, as the table's own. */
  unit?: { one: string; other: string };
  /** A checkbox's column first, as the table has with `selectable`. @default false */
  selectable?: boolean;
  /** An actions column last, as the table has with `rowActions`. @default false */
  rowActions?: boolean;
  /**
   * Each head holds its column's menu after its name, as the table's do with
   * `columnVisibilityFeature`, `columnOrderingFeature` or `columnPinningFeature`.
   * @default false
   */
  columnMenus?: boolean;
  /** Its size and place in the page's layout, as the table's own. */
  style?: LayoutStyle;
}

/** A data table while its rows, or its own code, are on their way: its head over a page of placeholders. */
export const DataTableSkeleton = ({
  "aria-label": label,
  columns,
  defaultSort,
  density,
  pageSize,
  unit,
  selectable = false,
  rowActions = false,
  columnMenus = false,
  style,
}: DataTableSkeletonProps) => {
  const { dataTable: words } = useI18n();
  // The columns the table shows at first: a hidden one is left out, never the first.
  const shown = columns.filter(
    (column, index) => index === 0 || column.hidden !== true
  );
  let sort: readonly DataTableSort[] = [];
  if (defaultSort !== undefined) {
    sort = "key" in defaultSort ? [defaultSort] : defaultSort;
  }
  return (
    // A region named as the table, so its name is there while the table under it is not (inert);
    // its status stands outside what is busy, so it is said, as UI SDK's lists and their status.
    <section
      data-slot="data-table-skeleton"
      aria-label={label}
      {...stylex.props(styles.root, style)}
    >
      <output {...stylex.props(visuallyHidden)}>
        {words.loading((unit ?? words.unit).other)}
      </output>
      <div inert aria-busy="true" {...stylex.props(styles.hold)}>
        <Table aria-label={label} density={density}>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead width={NARROW}>
                  <span {...stylex.props(styles.pick)} />
                </TableHead>
              )}
              {shown.map((column) => {
                const at = sort.findIndex((by) => by.key === column.id);
                return (
                  <TableHead
                    key={column.id}
                    align={column.align}
                    column={column.id}
                    hideBelow={column.hideBelow}
                    sortDirection={
                      column.sortable === true
                        ? (sort[at]?.order ?? "none")
                        : undefined
                    }
                    sortIndex={
                      sort.length > 1 && at !== -1 ? at + 1 : undefined
                    }
                    onSort={column.sortable === true ? sortsNothing : undefined}
                    actions={
                      columnMenus ? (
                        <span {...stylex.props(styles.after)}>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={words.columnMenu(column.header)}
                          >
                            <Icon icon={EllipsisIcon} />
                          </Button>
                        </span>
                      ) : undefined
                    }
                  >
                    {column.header}
                  </TableHead>
                );
              })}
              {rowActions && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            <DataTableSkeletonRows
              columns={shown}
              count={pageSize ?? 5}
              selectable={selectable}
              rowActions={rowActions}
            />
          </TableBody>
        </Table>
      </div>
    </section>
  );
};
