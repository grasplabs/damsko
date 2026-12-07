"use client";

import { BrandIcon } from "@grasp-os/ui/components/brand-icon";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGrid,
  ItemMedia,
  ItemTitle,
} from "@grasp-os/ui/components/item";
import { visuallyHidden } from "@grasp-os/ui/lib/styles";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

import { logos } from "../brand-icon/logos";

const tools = [
  { brand: "slack", name: "Slack", fact: "Messages and channels" },
  { brand: "notion", name: "Notion", fact: "Pages and databases" },
  { brand: "github", name: "GitHub", fact: "Code and issues" },
] as const;

// Choices taken: each tile a button that marks its tool as used, its edge then in the success
// colour with a soft glow round it. The glow is not read out, so the title says it too.
export default function ItemDone() {
  const [used, setUsed] = useState<readonly string[]>(["Slack"]);
  return (
    <ItemGrid aria-label="Tools your team uses" columns={3}>
      {tools.map((tool) => {
        const done = used.includes(tool.name);
        return (
          <Item
            key={tool.name}
            variant="outline"
            size="xs"
            done={done}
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
              <ItemTitle>
                {tool.name}
                {done && (
                  <span {...stylex.props(visuallyHidden)}> (in use)</span>
                )}
              </ItemTitle>
              <ItemDescription>{tool.fact}</ItemDescription>
            </ItemContent>
          </Item>
        );
      })}
    </ItemGrid>
  );
}
