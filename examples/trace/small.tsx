import { Text } from "@grasp-os/ui/components/text";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@grasp-os/ui/components/trace";
import { FileDocIcon, Icon, SearchIcon } from "@grasp-os/ui/lib/icons";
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

// A quiet line over an answer, which the answer outweighs: `size="sm"`, the small text, its steps a
// little closer, its trigger as tall as its words and grey when open too. The Trace inside the row
// takes the outer one's size, so its steps are small too; a failed one is said in red words.
export default function TraceSmall() {
  return (
    <div {...stylex.props(layout.column)}>
      <Trace size="sm">
        <TraceLine>
          <TraceTitle>Thought for 4 seconds</TraceTitle>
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
                <TraceIcon>
                  <Icon icon={SearchIcon} />
                </TraceIcon>
                <TraceTitle>Searched the web</TraceTitle>
                <TraceDescription>12 results</TraceDescription>
              </TraceLine>
              <TraceLine>
                <TraceIcon>
                  <Icon icon={FileDocIcon} />
                </TraceIcon>
                <TraceTitle>Read pricing-2026.pdf</TraceTitle>
              </TraceLine>
              <TraceLine status="error">
                <TraceIcon />
                <TraceTitle>Could not open the price list</TraceTitle>
              </TraceLine>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceLine>
          <TraceTitle>Wrote the answer</TraceTitle>
        </TraceLine>
      </Trace>
      <Text>
        Prices rose four percent this year, most of it in the second half.
      </Text>
    </div>
  );
}
