import { BrandIcon } from "@grasp-os/ui/components/brand-icon";
import {
  Item,
  ItemContent,
  ItemGrid,
  ItemMedia,
  ItemTitle,
} from "@grasp-os/ui/components/item";
import * as stylex from "@stylexjs/stylex";

import { logos } from "../brand-icon/logos";

const layout = stylex.create({
  // A page's narrow column: 40rem at most, the width of a form.
  column: { width: "100%", maxWidth: "40rem" },
});

const sources = [
  { brand: "google", name: "Google Drive" },
  { brand: "microsoft", name: "OneDrive" },
  { brand: "dropbox", name: "Dropbox" },
  { brand: "notion", name: "Notion" },
  { brand: "slack", name: "Slack" },
  { brand: "github", name: "GitHub" },
  { brand: "figma", name: "Figma" },
  { brand: "hubspot", name: "HubSpot" },
  { brand: "trello", name: "Trello" },
] as const;

// Short tiles in a narrow column: `tileSize="sm"` lets three stand a row in 40rem, where tiles at
// the default width would stand two. By the grid's own width, as `columns` always is: two a row in
// a narrower column, one on a phone.
export default function ItemTileSize() {
  return (
    <div {...stylex.props(layout.column)}>
      <ItemGrid aria-label="Sources" columns={3} tileSize="sm">
        {sources.map((source) => (
          <Item
            key={source.name}
            variant="outline"
            size="xs"
            href={`#${source.brand}`}
          >
            <ItemMedia align="center">
              <BrandIcon {...logos[source.brand]} size="sm" decorative />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{source.name}</ItemTitle>
            </ItemContent>
          </Item>
        ))}
      </ItemGrid>
    </div>
  );
}
