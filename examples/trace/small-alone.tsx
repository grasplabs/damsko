// A small Trace the touch specs measure (tests/touch-targets.spec.ts, tests/trace.spec.ts): a row
// alone in its trace and a link a gap under it, in a column that gives each of them half the gap,
// as a page sets controls a gap apart: the row's touch target leaves the link's presses to it.
import { Link } from "@grasp-os/ui/components/link";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from "@grasp-os/ui/components/trace";
import { size, space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  column: {
    display: "grid",
    gap: space["2"],
    justifyItems: "start",
    width: "100%",
    maxWidth: `calc(${size.popupWidth} * 1.6)`,
    "--tap-room-block": `calc(${space["2"]} / 2)`,
  },
});

export default function TraceSmallAlone() {
  return (
    <div {...stylex.props(layout.column)}>
      <Trace size="sm">
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceTitle>Read 2 files</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              <TraceLine>
                <TraceTitle>Read pricing-2026.pdf</TraceTitle>
              </TraceLine>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
      <Link href="#sources" variant="plain">
        See every source
      </Link>
    </div>
  );
}
