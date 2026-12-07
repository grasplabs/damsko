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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@grasp-os/ui/components/dropdown-menu";
import { useState } from "react";

// For the spec only (tests/dialog.spec.ts), at /examples/dialog/from-menu; not on the page. A
// menu's item opens the dialog by `open`: the menu closes first and its item leaves the page, so
// when the dialog closes, focus must go back to the menu's button.
export default function DialogFromMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Report</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onSelect={() => {
              setOpen(true);
            }}
          >
            Rename…
          </DropdownMenuItem>
          <DropdownMenuItem>Duplicate</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename the report</DialogTitle>
            <DialogDescription>
              The new name shows everywhere.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <DialogClose value="confirm">Rename</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
