import { BrandIcon } from "@grasp-os/ui/components/brand-icon";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGrid,
  ItemMedia,
  ItemTitle,
} from "@grasp-os/ui/components/item";
import { GlobeIcon, Icon } from "@grasp-os/ui/lib/icons";
import { font, size, space } from "@grasp-os/ui/lib/tokens.stylex";
import { iconVars } from "@grasp-os/ui/lib/vars.stylex";
import * as stylex from "@stylexjs/stylex";

import { logos } from "../brand-icon/logos";

const layout = stylex.create({
  // One quiet line, a mark and words, the words cut with an ellipsis at the tile's edge.
  line: {
    display: "flex",
    alignItems: "center",
    gap: space["1"],
    minWidth: 0,
    fontSize: font.textXs,
    lineHeight: font.textXsLine,
    [iconVars.size]: size.iconSm,
  },
  cut: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const places = [
  { brand: "google", name: "Google Drive", where: "European Union" },
  { brand: "microsoft", name: "OneDrive", where: "European Union" },
  { brand: "dropbox", name: "Dropbox", where: "United States" },
  { brand: "notion", name: "Notion", where: "United States" },
  { brand: "slack", name: "Slack", where: "Wherever your workspace is hosted" },
  { brand: "github", name: "GitHub", where: "United States" },
  { brand: "figma", name: "Figma", where: "United States" },
] as const;

// At most three tiles a row, by the grid's own width: seven places stand three, three and one where
// three fit at a tile's width, fewer where they don't (in a narrow panel, on a phone). Each tile's
// line is one line, cut at the tile's edge.
export default function ItemColumns() {
  return (
    <ItemGrid aria-label="Where your files are" columns={3}>
      {places.map((place) => (
        <Item
          key={place.name}
          variant="outline"
          size="xs"
          href={`#${place.brand}`}
        >
          <ItemMedia align="center">
            <BrandIcon {...logos[place.brand]} size="sm" decorative />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{place.name}</ItemTitle>
            <ItemDescription>
              <span {...stylex.props(layout.line)}>
                <Icon icon={GlobeIcon} />
                <span {...stylex.props(layout.cut)}>{place.where}</span>
              </span>
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGrid>
  );
}
