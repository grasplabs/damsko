"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerContent,
  DrawerTitle,
} from "@grasp-os/ui/components/drawer";
import { useState } from "react";

// For the spec only (tests/drawer.spec.ts), at /examples/drawer/by-prop;
// not on the page. It is opened by `open`, with no trigger of its own: a plain button sets what
// is asked, and its panel stays drawn under `open`, as every layer opened by `open` should.
// When it closes, focus must go back to that button.
export default function DrawerByProp() {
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
      <Drawer
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
          }
        }}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{asking}</DrawerTitle>
            <DrawerDescription>
              Everyone on the team gets it by email.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose>Not yet</DrawerClose>
            <DrawerClose value="confirm">Send</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
