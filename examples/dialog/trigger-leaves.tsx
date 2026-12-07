"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@grasp-os/ui/components/dialog";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

// For the spec only (tests/dialog.spec.ts), at /examples/dialog/trigger-leaves; not on the page.
// Each report's Edit button opens the dialog, and while it is open that report says it is being
// edited in the button's place: the trigger leaves the page while the dialog is open. When it
// closes, focus must stay among the reports, never fall to the page.
const reports = ["Quarterly summary", "Supplier list", "Team survey"];

const layout = stylex.create({
  list: {
    display: "grid",
    gap: space[3],
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  row: { display: "flex", alignItems: "center", gap: space[3] },
});

export default function DialogTriggerLeaves() {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul aria-label="Reports" {...stylex.props(layout.list)}>
      {reports.map((report) => (
        <li key={report} {...stylex.props(layout.row)}>
          {report}{" "}
          <Dialog
            onOpenChange={(open) => {
              setEditing(open ? report : null);
            }}
          >
            {editing === report ? (
              <span>Being edited</span>
            ) : (
              <DialogTrigger asChild>
                <Button variant="outline">{`Edit ${report}`}</Button>
              </DialogTrigger>
            )}
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{`Edit ${report}`}</DialogTitle>
                <DialogDescription>Changes save as you go.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>Done</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </li>
      ))}
    </ul>
  );
}
