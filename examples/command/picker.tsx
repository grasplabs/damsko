"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
} from "@grasp-os/ui/components/command";
import type { CommandItems } from "@grasp-os/ui/components/command";
import { colors, font, space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

const actions = [
  "Add a contact",
  "Archive the project",
  "Assign the task",
  "Change the due date",
  "Close the issue",
  "Copy the link",
  "Create a folder",
  "Delete the draft",
  "Duplicate the page",
  "Export as CSV",
  "Import contacts",
  "Invite people",
  "Leave the team",
  "Mark as done",
  "Move to another folder",
  "Open the settings",
  "Pin to the top",
  "Rename the file",
  "Restore a version",
  "Schedule a meeting",
  "Share with the team",
  "Start a new project",
];

const commands: CommandItems = actions.map((action) => ({
  value: action.toLowerCase().replaceAll(" ", "-"),
  label: action,
}));

const layout = stylex.create({
  stack: { display: "grid", gap: space[3], justifyItems: "start" },
  said: {
    margin: 0,
    fontFamily: font.sans,
    fontSize: font.textSm,
    lineHeight: font.textSmLine,
    color: colors.mutedForeground,
  },
});

// A palette that is the page's one question, not a quick jump: `size="lg"`, wider, of a fixed
// height and on the window's middle, so nothing moves while someone types, finds nothing, or waits.
export default function CommandPicker() {
  const [said, setSaid] = useState("Nothing run yet.");
  return (
    <div {...stylex.props(layout.stack)}>
      <CommandDialog
        aria-label="Find an action"
        size="lg"
        shortcut={null}
        trigger="Find an action"
        items={commands}
        onAction={(value) => {
          const ran = actions.find(
            (action) => action.toLowerCase().replaceAll(" ", "-") === value
          );
          setSaid(`Ran: ${ran ?? value}.`);
        }}
      >
        <CommandInput />
        <CommandEmpty />
        <CommandList />
      </CommandDialog>
      <p aria-live="polite" {...stylex.props(layout.said)}>
        {said}
      </p>
    </div>
  );
}
