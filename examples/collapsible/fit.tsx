import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@grasp-os/ui/components/collapsible";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  box: { width: "100%", maxWidth: 300 },
  // A box that shrinks to fit: the collapsible as wide as its trigger.
  shrink: { width: "fit-content", maxWidth: "100%" },
});

// Only as wide as its words: one quiet line that opens, among other words, in a box that shrinks
// to fit it.
export default function CollapsibleFit() {
  return (
    <div {...stylex.props(layout.box)}>
      <Collapsible fitContent style={layout.shrink}>
        <CollapsibleTrigger>Thought for 12 seconds</CollapsibleTrigger>
        <CollapsibleContent>
          The question is about terms, not prices alone, so payment days and
          notice periods count too.
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
