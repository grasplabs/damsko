"use client";

import { Button } from "@grasp-os/ui/components/button";
import { Markdown } from "@grasp-os/ui/components/markdown";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

// For the spec only (tests/markdown.spec.ts), at /examples/markdown/math-growing; not on the page.
// A formula in a sentence, written past the 4,000 characters a formula is drawn up to: drawn while
// it is under them, its TeX once it is past them. It grows only when Write more is pressed, so a
// spec that measures it (tests/base.spec.ts) never meets it growing on a timer of its own.
const grown = (terms: number) =>
  `A long one: $$${"x+".repeat(terms)}x$$ and on.`;

const layout = stylex.create({
  column: { display: "grid", gap: space["4"], width: "100%", maxWidth: 704 },
});

const FIRST = 1980;
const LAST = 2040;
const STEP = 30;

export default function MarkdownMathGrowing() {
  const [terms, setTerms] = useState(FIRST);
  const done = terms >= LAST;
  return (
    <div data-done={done ? "" : undefined} {...stylex.props(layout.column)}>
      <Markdown streaming={!done}>{grown(terms)}</Markdown>
      <div>
        <Button
          variant="outline"
          disabled={done}
          onClick={() => {
            setTerms((now) => Math.min(now + STEP, LAST));
          }}
        >
          Write more
        </Button>
      </div>
    </div>
  );
}
