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

/** The words said after the title, or undefined when nothing follows it. */
const saidAfter = (markup: string): string | undefined =>
  /Slack<span[^>]*>, (?<words>[^<]*)<\/span>/u.exec(
    markup.replaceAll("<!-- -->", "")
  )?.groups?.words;

const drawWith = (
  props: {
    status?: "complete";
    statusText?: string;
    href?: string;
    onClick?: () => null;
    "aria-pressed"?: boolean;
  } = {}
) =>
  saidAfter(
    renderToStaticMarkup(
      <Item {...props}>
        <ItemContent>
          <ItemTitle>Slack</ItemTitle>
        </ItemContent>
      </Item>
    )
  );

const button = { onClick: () => null };

describe("a complete row's own status word (statusText)", () => {
  test.each([
    ["a plain row", {}],
    ["a link", { href: "#slack" }],
    ["a button", button],
    ["a toggle button that is on", { ...button, "aria-pressed": true }],
    ["a toggle button that is off", { ...button, "aria-pressed": false }],
  ])("%s says it in place of the generic word", (_, props) => {
    expect(
      drawWith({ status: "complete", statusText: "connected", ...props })
    ).toBe("connected");
  });

  test("with no status nothing is said, whatever the word", () => {
    expect(drawWith({ statusText: "connected" })).toBeUndefined();
  });

  test.each([
    ["empty", ""],
    ["only spaces", "   "],
  ])(
    "%s words are none: a row says the generic word, a toggle that is on nothing",
    (_, statusText) => {
      expect({
        plain: drawWith({ status: "complete", statusText }),
        toggle: drawWith({
          status: "complete",
          statusText,
          ...button,
          "aria-pressed": true,
        }),
      }).toStrictEqual({ plain: "done", toggle: undefined });
    }
  );
});
