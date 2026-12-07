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
} from "@grasp-os/ui/components/dialog";
import { useState } from "react";

// For the spec only (tests/dialog.spec.ts), at /examples/dialog/by-prop;
// not on the page. It is opened by `open`, with no trigger of its own: a plain button sets what
// is asked, and its panel stays drawn under `open`, as every layer opened by `open` should.
// When it closes, focus must go back to that button.
export default function DialogByProp() {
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
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{asking}</DialogTitle>
            <DialogDescription>
              Everyone on the team gets it by email.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Not yet</DialogClose>
            <DialogClose value="confirm">Send</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
