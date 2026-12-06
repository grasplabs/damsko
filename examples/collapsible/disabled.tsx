import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@grasp-os/ui/components/collapsible";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: { display: "grid", gap: space["4"], width: "100%", maxWidth: 300 },
});

export default function CollapsibleDisabled() {
  return (
    <div {...stylex.props(layout.column)}>
      <Collapsible disabled>
        <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>
        <CollapsibleContent>Only an owner can change these.</CollapsibleContent>
      </Collapsible>
      <Collapsible disabled variant="plain">
        <CollapsibleTrigger size="default">Earlier answers</CollapsibleTrigger>
        <CollapsibleContent>None are kept for this survey.</CollapsibleContent>
      </Collapsible>
    </div>
  );
}
