"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
} from "@grasp-os/ui/components/command";
import type { CommandItems } from "@grasp-os/ui/components/command";
import { GlobeIcon } from "@grasp-os/ui/lib/icons";
import { colors, font, space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

const countries = [
  "Argentina",
  "Australia",
  "Austria",
  "Belgium",
  "Brazil",
  "Canada",
  "Chile",
  "Denmark",
  "Finland",
  "France",
  "Germany",
  "Ireland",
  "Italy",
  "Japan",
  "Mexico",
  "Netherlands",
  "New Zealand",
  "Norway",
  "Portugal",
  "Spain",
  "Sweden",
  "Switzerland",
];

const choices: CommandItems = countries.map((country) => ({
  value: country.toLowerCase().replaceAll(" ", "-"),
  label: country,
  icon: GlobeIcon,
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

// A palette that is the page's one question, not a quick jump: `size="large"`, wider, on the
// window's middle, its list one height whatever it shows, so nothing moves while someone types.
export default function CommandLarge() {
  const [said, setSaid] = useState("No country chosen yet.");
  return (
    <div {...stylex.props(layout.stack)}>
      <CommandDialog
        aria-label="Choose a country"
        size="large"
        shortcut={null}
        trigger="Choose a country"
        items={choices}
        onAction={(value) => {
          const chosen = countries.find(
            (country) => country.toLowerCase().replaceAll(" ", "-") === value
          );
          setSaid(`Chosen: ${chosen ?? value}.`);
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
