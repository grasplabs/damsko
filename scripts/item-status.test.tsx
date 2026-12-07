// An Item's status in words, drawn on the server: said after the title unless the row really is a
// toggle button that is on, whose pressed state says it; a link or a plain row says it whatever it
// is given.
//
//   pnpm exec vp test scripts/item-status.test.tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { Item, ItemContent, ItemTitle } from "../src/components/item";

const draw = (props: {
  href?: string;
  onClick?: () => null;
  "aria-pressed"?: boolean;
}) =>
  renderToStaticMarkup(
    <Item status="complete" {...props}>
      <ItemContent>
        <ItemTitle>Slack</ItemTitle>
      </ItemContent>
    </Item>
  );

describe("a complete row's status in words", () => {
  test("a toggle button says it by its pressed state, not again in words", () => {
    const markup = draw({ onClick: () => null, "aria-pressed": true });
    expect({
      pressed: markup.includes('aria-pressed="true"'),
      said: markup.includes(", done"),
    }).toStrictEqual({ pressed: true, said: false });
  });

  test("a link given aria-pressed is no toggle: it says its status in words", () => {
    const markup = draw({ href: "#slack", "aria-pressed": true });
    expect({
      pressed: markup.includes("aria-pressed"),
      said: markup.includes(", done"),
    }).toStrictEqual({ pressed: false, said: true });
  });

  test("a plain row says it in words", () => {
    expect(draw({}).includes(", done")).toBeTruthy();
  });

  test("a toggle button that is off still says it in words", () => {
    const markup = draw({ onClick: () => null, "aria-pressed": false });
    expect({
      pressed: markup.includes('aria-pressed="false"'),
      said: markup.includes(", done"),
    }).toStrictEqual({ pressed: true, said: true });
  });
});
