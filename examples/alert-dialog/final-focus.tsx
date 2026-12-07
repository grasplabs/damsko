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
  AlertDialogTrigger,
} from "@grasp-os/ui/components/alert-dialog";
import { Button } from "@grasp-os/ui/components/button";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

/** New draft, once Delete draft is gone; nothing while it is there. */
const afterDelete = () =>
  document.querySelector("[data-delete-draft]") === null
    ? (document.querySelector<HTMLElement>("[data-new-draft]") ?? undefined)
    : undefined;

const layout = stylex.create({
  bar: { display: "flex", gap: space["2"] },
});

// For the check only (tests/alert-dialog.spec.ts), at /examples/alert-dialog/final-focus; not on
// the page. Saying yes removes the draft and its Delete button with it; `finalFocus` then gives
// focus to New draft. Kept, it gives nothing, and focus goes back to Delete as by default.
export default function AlertDialogFinalFocus() {
  const [draft, setDraft] = useState(true);
  return (
    <div {...stylex.props(layout.bar)}>
      <Button
        size="sm"
        variant="outline"
        data-new-draft=""
        onClick={() => {
          setDraft(true);
        }}
      >
        New draft
      </Button>
      {draft && (
        <AlertDialog
          onOpenChange={(next, details) => {
            if (!next && details.returnValue === "confirm") {
              setDraft(false);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="outline" data-delete-draft="">
              Delete draft
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent finalFocus={afterDelete}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this draft?</AlertDialogTitle>
              <AlertDialogDescription>It goes for good.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction variant="destructive" value="confirm">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
