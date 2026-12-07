"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@grasp-os/ui/components/sheet";
import { useState } from "react";

// For the spec only (tests/sheet.spec.ts), at /examples/sheet/by-prop;
// not on the page. It is opened by `open`, with no trigger of its own: a plain button sets what
// is asked, and its panel stays drawn under `open`, as every layer opened by `open` should.
// When it closes, focus must go back to that button.
export default function SheetByProp() {
  // What is asked stays after the answer, so the closing panel keeps its words; `open` says
  // whether it is asked now.
  const [asking, setAsking] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setAsking("Send the report?");

          setOpen(true);
        }}
      >
        Ask
      </Button>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
          }
        }}
      >
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{asking}</SheetTitle>
            <SheetDescription>
              Everyone on the team gets it by email.
            </SheetDescription>
          </SheetHeader>
          <SheetFooter>
            <SheetClose>Not yet</SheetClose>
            <SheetClose variant="default" value="confirm">
              Send
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
