"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@grasp-os/ui/components/alert-dialog";
import { Button } from "@grasp-os/ui/components/button";
import { useState } from "react";

// For the spec only (tests/alert-dialog.spec.ts), at /examples/alert-dialog/empties; not on the
// page. A list's last row asks in an Alert dialog opened by `open`, its panel drawn under `open`;
// saying yes empties the list, and the page shows its empty state in the list's place. Focus must
// go to that empty state's button, never to the page.
export default function AlertDialogEmpties() {
  const [rows, setRows] = useState(["Quarterly summary"]);
  // What is asked stays after the answer, so the closing panel keeps its words; `open` says
  // whether it is asked now.
  const [asking, setAsking] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <>
      {rows.length === 0 ? (
        <Button
          variant="outline"
          onClick={() => {
            setRows(["Quarterly summary"]);
          }}
        >
          Restore
        </Button>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row}>
              <Button
                variant="outline"
                onClick={() => {
                  setAsking(row);
                  setOpen(true);
                }}
              >
                Delete {row}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog
        open={open}
        onOpenChange={(next, details) => {
          if (next) {
            return;
          }
          if (details.returnValue === "confirm") {
            setRows((now) => now.filter((row) => row !== asking));
          }
          setOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {asking}?</AlertDialogTitle>
            <AlertDialogDescription>
              It goes for good, with its history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction variant="destructive" value="confirm">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
