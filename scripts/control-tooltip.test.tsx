// A control's tooltip, drawn on the server: words that only repeat the control's name, whatever
// their case and spacing, are shown as its name (`data-tooltip-trigger="name"`) and never describe
// it; other words describe it.
//
//   pnpm exec vp test scripts/control-tooltip.test.tsx
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import { Button } from "../src/components/button";

/** Whether the control is described by its tooltip (`aria-describedby`). */
const described = (markup: string) => markup.includes("aria-describedby=");

/** How the tooltip's trigger is marked: "name" when its words are the control's name. */
const marked = (markup: string) =>
  /data-tooltip-trigger="(?<mark>[^"]*)"/u.exec(markup)?.groups?.mark;

describe("a control's tooltip that repeats its name", () => {
  test("the same words as its aria-label, in another case and spacing, show its name", () => {
    expect(
      marked(
        renderToStaticMarkup(
          <Button size="icon" aria-label="Zoom  in" tooltip=" zoom in ">
            +
          </Button>
        )
      )
    ).toBe("name");
  });

  test("the same words as its own words, with no aria-label, show its name", () => {
    expect(
      marked(renderToStaticMarkup(<Button tooltip="save">Save</Button>))
    ).toBe("name");
  });

  test("other words describe it", () => {
    expect(
      marked(renderToStaticMarkup(<Button tooltip="Save a copy">Save</Button>))
    ).toBe("");
  });

  test("a blank name is never taken as repeated", () => {
    expect(
      marked(
        renderToStaticMarkup(
          <Button size="icon" aria-label=" " tooltip=" ">
            +
          </Button>
        )
      )
    ).toBe("");
  });

  test("words that repeat its name describe nothing; other words describe it", () => {
    expect(
      described(renderToStaticMarkup(<Button tooltip="Save">Save</Button>))
    ).toBeFalsy();
    expect(
      described(
        renderToStaticMarkup(<Button tooltip="Save a copy">Save</Button>)
      )
    ).toBeTruthy();
  });

  test("a control named by another element is described by its tooltip, whatever its words", () => {
    const markup = renderToStaticMarkup(
      <Button aria-labelledby="heading" tooltip="Save">
        Save
      </Button>
    );
    expect({
      mark: marked(markup),
      described: described(markup),
    }).toStrictEqual({ mark: "", described: true });
  });
});
