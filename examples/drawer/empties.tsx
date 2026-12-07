"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@grasp-os/ui/components/drawer";
import { useState } from "react";

// For the spec only (tests/drawer.spec.ts), at /examples/drawer/empties; not on the
// page. A list's last row asks in a drawer opened by `open`, its panel drawn under `open`;
// saying yes empties the list, and the page shows its empty state in the list's place. Focus must
// go to that empty state's button, never to the page.
export default function DrawerEmpties() {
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
      <Drawer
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
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Delete {asking}?</DrawerTitle>
            <DrawerDescription>
              It goes for good, with its history.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose>Keep it</DrawerClose>
            <DrawerClose variant="destructive" value="confirm">
              Delete
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
