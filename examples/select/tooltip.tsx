import { Button } from "@grasp-os/ui/components/button";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@grasp-os/ui/components/select";
import { Icon, ZoomInIcon, ZoomOutIcon } from "@grasp-os/ui/lib/icons";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const zooms = ["50%", "75%", "100%", "150%", "200%"];

const layout = stylex.create({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: space["1"],
    // On a touch screen each tool's target reaches the middle of the gap to the next.
    "--tap-room-inline": `calc(${space["1"]} / 2)`,
  },
});

// A select among a bar's tools that shows only its value: its tooltip says what it chooses, under a
// resting pointer and on keyboard focus, as a Button's does.
export default function SelectTooltip() {
  return (
    <div role="toolbar" aria-label="View" {...stylex.props(layout.bar)}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom out"
        tooltip="Zoom out"
      >
        <Icon icon={ZoomOutIcon} />
      </Button>
      <Select items={zooms} defaultValue="100%">
        <SelectTrigger
          size="sm"
          variant="ghost"
          tooltip="Zoom"
          aria-label="Zoom"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent />
      </Select>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom in"
        tooltip="Zoom in"
      >
        <Icon icon={ZoomInIcon} />
      </Button>
    </div>
  );
}
