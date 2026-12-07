// A small Trace the touch specs measure (tests/touch-targets.spec.ts, tests/trace.spec.ts): two rows
// that open right after each other, each row's touch target stopping where the other's row starts.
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
    width: "100%",
    maxWidth: `calc(${size.popupWidth} * 1.6)`,
  },
});

export default function TraceSmallRows() {
  return (
    <div {...stylex.props(layout.column)}>
      <Trace size="sm">
        <TraceLine>
          <TraceTitle>Thought briefly</TraceTitle>
        </TraceLine>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceTitle>Looked at 3 sources</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              <TraceLine>
                <TraceTitle>Searched the web</TraceTitle>
              </TraceLine>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceTitle>Ran 2 checks</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              <TraceLine>
                <TraceTitle>Checked the totals</TraceTitle>
              </TraceLine>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceLine>
          <TraceTitle>Wrote the answer</TraceTitle>
        </TraceLine>
      </Trace>
    </div>
  );
}
