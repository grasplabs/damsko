"use client";

import {
  AppShell,
  AppShellHeader,
  AppShellPage,
} from "@grasp-os/ui/blocks/app-shell-01/app-shell-01";
import { Button } from "@grasp-os/ui/components/button";
import { KeyValueList } from "@grasp-os/ui/components/key-value";
import { PageHeader } from "@grasp-os/ui/components/page-header";
import {
  SidePanel,
  SidePanelContent,
  SidePanelHeader,
  SidePanelSection,
} from "@grasp-os/ui/components/side-panel";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@grasp-os/ui/components/sidebar";
import {
  FileIcon,
  Icon,
  InboxIcon,
  LinkIcon,
  StarIcon,
} from "@grasp-os/ui/lib/icons";
import {
  colors,
  font,
  radius,
  size,
  space,
} from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

// The app's window: as wide as the stage, a corner the card's nests in, and a soft edge.
const layout = stylex.create({
  window: {
    width: "100%",
    height: 640,
    overflow: "hidden",
    borderRadius: radius.md,
    cornerShape: radius.shape,
    boxShadow: `0 0 0 ${size.hairline} ${colors.border}`,
  },
  shell: { height: "100%", minHeight: 0 },
  // The note: paragraphs under its head, long enough to scroll.
  body: {
    display: "grid",
    gap: space["4"],
    maxWidth: "42rem",
  },
  paragraph: {
    margin: 0,
    fontSize: font.textSm,
    lineHeight: font.textSmLine,
    color: colors.bodyForeground,
  },
  facts: { paddingInline: space["4"] },
});

const places = [
  { name: "Inbox", icon: InboxIcon },
  { name: "Notes", icon: FileIcon },
];

const facts = [
  { id: "owner", label: "Owner", value: "Mara Jensen" },
  { id: "people", label: "People", value: "8" },
  { id: "interviewed", label: "Interviewed", value: "Not yet" },
];

const paragraphs = Array.from(
  { length: 9 },
  (_, index) =>
    `Point ${index + 1}: who in Finance owns which close, what they asked for, and what still needs an answer before the interviews.`
);

// Details opens and closes the panel in the layout shown: beside the page, or its sheet on a narrow
// window.
const DetailsButton = ({
  beside,
  sheet,
  onBesideChange,
  onSheetChange,
}: {
  beside: boolean;
  sheet: boolean;
  onBesideChange: (open: boolean) => void;
  onSheetChange: (open: boolean) => void;
}) => {
  const { isMobile } = useSidebar();
  const open = isMobile ? sheet : beside;
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-pressed={open}
      onClick={() => {
        (isMobile ? onSheetChange : onBesideChange)(!open);
      }}
    >
      Details
    </Button>
  );
};

// A note's page, its head a banner (PageHeader variant="banner"): flush under the shell's header,
// edge to edge of the card, the dither faint behind the title, one hairline along its foot. Its
// actions stand on the title's line; Details opens the page's own panel, where the band ends at the
// panel's line.
export default function PageHeaderBand() {
  // The panel keeps one state beside the page and one for its sheet on a narrow window.
  const [details, setDetails] = useState(false);
  const [detailsSheet, setDetailsSheet] = useState(false);
  return (
    <div {...stylex.props(layout.window)}>
      <AppShell
        style={layout.shell}
        sidebar={
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {places.map((place) => (
                    <SidebarMenuItem key={place.name}>
                      <SidebarMenuButton
                        asChild
                        isActive={place.name === "Notes"}
                      >
                        <a href={`#${place.name.toLowerCase()}`}>
                          <Icon icon={place.icon} />
                          {place.name}
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        }
        panel={
          <SidePanel aria-label="Finance details">
            <SidePanelHeader
              title="Details"
              onClose={() => {
                setDetails(false);
              }}
            />
            <SidePanelContent>
              <SidePanelSection title="About this group">
                <div {...stylex.props(layout.facts)}>
                  <KeyValueList
                    orientation="horizontal"
                    divided
                    items={facts}
                  />
                </div>
              </SidePanelSection>
            </SidePanelContent>
          </SidePanel>
        }
        panelOpen={details}
        onPanelOpenChange={setDetails}
        panelOpenMobile={detailsSheet}
        onPanelOpenMobileChange={setDetailsSheet}
      >
        <AppShellHeader
          breadcrumb={[
            { label: "Notes", href: "#notes" },
            { label: "Reports", href: "#notes/reports" },
          ]}
          title="Finance"
        />
        <AppShellPage>
          <PageHeader
            variant="banner"
            title="Finance"
            description="8 people. Not interviewed yet."
            actions={
              <>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Add to favourites"
                >
                  <Icon icon={StarIcon} />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Copy the link"
                >
                  <Icon icon={LinkIcon} />
                </Button>
                <DetailsButton
                  beside={details}
                  sheet={detailsSheet}
                  onBesideChange={setDetails}
                  onSheetChange={setDetailsSheet}
                />
              </>
            }
          />
          <div {...stylex.props(layout.body)}>
            {paragraphs.map((text) => (
              <p key={text} {...stylex.props(layout.paragraph)}>
                {text}
              </p>
            ))}
          </div>
        </AppShellPage>
      </AppShell>
    </div>
  );
}
