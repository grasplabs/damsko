"use client";

import { BrandIcon } from "@grasp-os/ui/components/brand-icon";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGrid,
  ItemMedia,
  ItemStatusMark,
  ItemTitle,
} from "@grasp-os/ui/components/item";
import { useState } from "react";

import { logos } from "../brand-icon/logos";

const sources = [
  { brand: "dropbox", name: "Dropbox", fact: "Files and folders" },
  { brand: "google", name: "Google Drive", fact: "Docs and sheets" },
  { brand: "microsoft", name: "OneDrive", fact: "Files and folders" },
] as const;

// Tiles that ask for a source, each a toggle button: on, it is complete, and a screen reader hears
// the page's own word after its name ("Dropbox, requested", pressed) in place of the generic one,
// which the pressed state would leave out.
export default function ItemStatusText() {
  const [asked, setAsked] = useState<readonly string[]>(["Dropbox"]);
  return (
    <ItemGrid aria-label="Sources to ask for" columns={3}>
      {sources.map((source) => {
        const on = asked.includes(source.name);
        return (
          <Item
            key={source.name}
            variant="outline"
            size="xs"
            status={on ? "complete" : undefined}
            statusText="requested"
            aria-pressed={on}
            onClick={() => {
              setAsked((was) =>
                was.includes(source.name)
                  ? was.filter((name) => name !== source.name)
                  : [...was, source.name]
              );
            }}
          >
            <ItemMedia align="center">
              <BrandIcon {...logos[source.brand]} size="sm" decorative />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{source.name}</ItemTitle>
              <ItemDescription>{source.fact}</ItemDescription>
            </ItemContent>
            <ItemStatusMark />
          </Item>
        );
      })}
    </ItemGrid>
  );
}
