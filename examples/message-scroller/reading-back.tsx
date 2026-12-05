"use client";

import { Button } from "@grasp-os/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@grasp-os/ui/components/collapsible";
import { Marker, MarkerContent } from "@grasp-os/ui/components/marker";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@grasp-os/ui/components/message-scroller";
import { size, space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useState } from "react";

import { frame } from "./frame";
import { StandInMessage } from "./stand-in";

declare global {
  interface Window {
    /** For a spec (tests/message-scroller.spec.ts): takes a row out, as a chat drops one. */
    messageScrollerReadingBack?: { remove: (messageId: string) => void };
  }
}

// Turns of every height, as a chat's are: each answer with its steps folded under it, one taller
// than the view, and earlier ones that come in taller than the browser guesses a row it has not
// drawn yet; the day over the first, a row beside what is read (`aside`), which earlier turns of
// its day come in under. Reading back, what you read stays put: opening or closing an answer's
// steps moves nothing above them, and earlier turns loading at the very top leave the turn you
// were on where it was. A spec takes a row out through `window.messageScrollerReadingBack`, as a
// chat drops one.

const words = (n: number) =>
  Array.from(
    { length: n },
    (_, at) =>
      `Line ${at + 1} of the answer: the north renewals are due on Friday.`
  ).join("\n");

interface Turn {
  id: string;
  question: string;
  lines: number;
}

const turnsFrom = (from: number, count: number): Turn[] =>
  Array.from({ length: count }, (_, n) => {
    const at = from + n;
    return {
      id: String(at),
      question: `Question ${at + 1}: what is due this week?`,
      // Every answer longer than the browser's guess, and the twelfth taller than the view.
      lines: at === 11 ? 30 : 4 + (at % 3) * 2,
    };
  });

const layout = stylex.create({
  column: {
    display: "grid",
    gap: space["3"],
    justifyItems: "start",
    width: "100%",
    maxWidth: `calc(${size.popupWidth} * 1.8)`,
  },
  steps: { display: "grid", gap: space["1"] },
});

const Answer = ({ turn }: { turn: Turn }) => (
  <div {...stylex.props(layout.steps)}>
    <StandInMessage
      turn={{ id: turn.id, role: "assistant", text: words(turn.lines) }}
    />
    <Collapsible>
      <CollapsibleTrigger>{`Steps of answer ${Number(turn.id) + 1}`}</CollapsibleTrigger>
      <CollapsibleContent>
        <StandInMessage
          turn={{
            id: `${turn.id}-steps`,
            role: "assistant",
            text: words(8),
          }}
        />
      </CollapsibleContent>
    </Collapsible>
  </div>
);

export default function MessageScrollerReadingBack() {
  const [first, setFirst] = useState(10);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    window.messageScrollerReadingBack = {
      remove: (messageId) => {
        setRemoved((was) => new Set([...was, messageId]));
      },
    };
    return () => {
      delete window.messageScrollerReadingBack;
    };
  }, []);
  const turns = turnsFrom(first, 16 - first);
  return (
    <div {...stylex.props(layout.column)}>
      <Button
        variant="outline"
        size="sm"
        disabled={first === 0}
        onClick={() => {
          setFirst(Math.max(0, first - 5));
        }}
      >
        Load earlier messages
      </Button>
      <div {...stylex.props(frame.box)}>
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport aria-label="Conversation with the assistant">
              <MessageScrollerContent>
                <MessageScrollerItem key="day" messageId="day" aside>
                  <Marker variant="separator">
                    <MarkerContent>Today</MarkerContent>
                  </Marker>
                </MessageScrollerItem>
                {turns.flatMap((turn) =>
                  [
                    <MessageScrollerItem
                      key={`${turn.id}-q`}
                      messageId={`${turn.id}-q`}
                      scrollAnchor
                    >
                      <StandInMessage
                        turn={{
                          id: `${turn.id}-q`,
                          role: "user",
                          text: turn.question,
                        }}
                      />
                    </MessageScrollerItem>,
                    <MessageScrollerItem key={turn.id} messageId={turn.id}>
                      <Answer turn={turn} />
                    </MessageScrollerItem>,
                  ].filter((row) => !removed.has(String(row.key)))
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      </div>
    </div>
  );
}
