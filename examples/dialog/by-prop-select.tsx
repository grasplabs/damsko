"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@grasp-os/ui/components/dialog";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@grasp-os/ui/components/select";
import { useState } from "react";

// For the spec only (tests/dialog.spec.ts), at /examples/dialog/by-prop-select; not on the page.
// As by-prop, with a Select inside: its list opens outside the dialog's panel, and once a choice is
// made and the dialog closes, focus must still go back to the button that asked.
export default function DialogByPropSelect() {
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
          <DialogBody>
            <Select items={["Everyone", "Managers"]} defaultValue="Everyone">
              <SelectTrigger aria-label="Send to">
                <SelectValue />
              </SelectTrigger>
              <SelectContent />
            </Select>
          </DialogBody>
          <DialogFooter>
            <DialogClose>Not yet</DialogClose>
            <DialogClose value="confirm">Send</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
