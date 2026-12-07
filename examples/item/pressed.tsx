"use client";

import { BrandIcon } from "@grasp-os/ui/components/brand-icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGrid,
  ItemMedia,
  ItemStatusMark,
  ItemTitle,
} from "@grasp-os/ui/components/item";
import { useState } from "react";

import { logos } from "../brand-icon/logos";

const tools = [
  { brand: "slack", name: "Slack", fact: "Messages and channels" },
  { brand: "notion", name: "Notion", fact: "Pages and databases" },
  { brand: "github", name: "GitHub", fact: "Code and issues" },
] as const;

// Tiles that turn on and off: each a toggle button (`aria-pressed`), complete while on, its edge in
// the success colour with a soft glow inside it and a check at its end. The pressed state says it to
// a screen reader, so the row's own word for its status is left out.
export default function ItemPressed() {
  const [used, setUsed] = useState<readonly string[]>(["Slack"]);
  return (
    <ItemGrid aria-label="Tools your team uses" columns={3}>
      {tools.map((tool) => {
        const on = used.includes(tool.name);
        return (
          <Item
            key={tool.name}
            variant="outline"
            size="xs"
            status={on ? "complete" : undefined}
            aria-pressed={on}
            onClick={() => {
              setUsed((was) =>
                was.includes(tool.name)
                  ? was.filter((name) => name !== tool.name)
                  : [...was, tool.name]
              );
            }}
          >
            <ItemMedia align="center">
              <BrandIcon {...logos[tool.brand]} size="sm" decorative />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{tool.name}</ItemTitle>
              <ItemDescription>{tool.fact}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <ItemStatusMark />
            </ItemActions>
          </Item>
        );
      })}
    </ItemGrid>
  );
}
