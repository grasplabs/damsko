"use client";

import {
  AppShell,
  AppShellHeader,
  AppShellPage,
} from "@grasp-os/ui/blocks/app-shell-01/app-shell-01";
import { AppShellNav } from "@grasp-os/ui/blocks/app-shell-01/app-shell-01-sidebar";
import type {
  AppShellNavRow,
  AppShellRowStatus,
} from "@grasp-os/ui/blocks/app-shell-01/app-shell-01-sidebar";
import { Button } from "@grasp-os/ui/components/button";
import { PageHeader } from "@grasp-os/ui/components/page-header";
import { PauseIcon, TrashIcon } from "@grasp-os/ui/lib/icons";
import { colors, radius, size } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

const layout = stylex.create({
  // The app's window: the card's corner plus the room round it, so the two corners nest.
  frame: {
    width: "100%",
    height: 420,
    overflow: "hidden",
    borderRadius: `calc(${radius.md} + ${size.sidebarCardGap})`,
    cornerShape: radius.shape,
    boxShadow: `0 0 0 ${size.hairline} ${colors.border}`,
  },
  shell: { height: "100%", minHeight: 0 },
});

const waits: AppShellRowStatus = { icon: PauseIcon, label: "Waiting for you" };

// A row's status: the product's own still mark at the row's end, where the Working mark and the
// unread dot stand, in their place while it is given. A long name with a menu, at work and unread
// too: the status is what the row says. A row without a menu, a button rather than a link: it moves
// the page itself. And one whose status comes and goes
// as the work behind it moves on, from the page's button: its name fits whole until the mark takes
// its room.
export default function AppShellStatus() {
  const [place, setPlace] = useState("review");
  const [held, setHeld] = useState(false);
  const row = (
    id: string,
    label: string,
    rest: Partial<AppShellNavRow> = {}
  ): AppShellNavRow => ({
    id,
    label,
    href: `#${id}`,
    current: place === id,
    quiet: true,
    onClick: () => {
      setPlace(id);
    },
    ...rest,
  });
  const rows = [
    row(
      "review",
      "Quarterly board review with finance, legal and the auditors",
      {
        status: waits,
        working: true,
        unread: true,
        actions: [
          {
            value: "delete",
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
          },
        ],
      }
    ),
    {
      id: "expenses",
      label: "Expenses",
      current: place === "expenses",
      quiet: true,
      status: waits,
      onClick: () => {
        setPlace("expenses");
      },
    },
    row(
      "import",
      "Nightly import of every ledger",
      held ? { status: waits } : {}
    ),
  ];
  const title = rows.find((each) => each.id === place)?.label ?? "";
  return (
    <div {...stylex.props(layout.frame)}>
      <AppShell
        style={layout.shell}
        sidebar={
          <AppShellNav
            aria-label="Main"
            groups={[{ id: "reports", label: "Reports", rows }]}
          />
        }
      >
        <AppShellHeader title={title} />
        <AppShellPage>
          <PageHeader
            title={title}
            actions={
              <Button
                variant="outline"
                onClick={() => {
                  setHeld((now) => !now);
                }}
              >
                {held ? "Let the import go" : "Hold the import"}
              </Button>
            }
          />
        </AppShellPage>
      </AppShell>
    </div>
  );
}
