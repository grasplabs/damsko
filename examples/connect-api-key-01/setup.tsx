"use client";

import { ConnectApiKey } from "@grasp-os/ui/blocks/connect-api-key-01/connect-api-key-01";
import type { ConnectApiKeyProvider } from "@grasp-os/ui/blocks/connect-api-key-01/connect-api-key-01";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@grasp-os/ui/components/alert";
import { Button } from "@grasp-os/ui/components/button";
import { Heading } from "@grasp-os/ui/components/heading";
import { space } from "@grasp-os/ui/lib/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

import { logos } from "../brand-icon/logos";

const layout = stylex.create({
  page: {
    display: "grid",
    rowGap: space["6"],
    justifyItems: "start",
    width: "100%",
    maxWidth: "40rem",
  },
  block: { width: "100%" },
});

const providers: ConnectApiKeyProvider[] = [
  {
    id: "anthropic",
    name: "Anthropic",
    logo: logos.claude.logo,
    placeholder: "sk-ant-…",
  },
  {
    id: "openai",
    name: "OpenAI",
    logo: logos.chatgpt.logo,
    placeholder: "sk-proj-…",
  },
  {
    id: "mistral",
    name: "Mistral AI",
    logo: logos.mistral.logo,
  },
];

const FORM = "setup-ai-key";

// A step of a setup, whose own title says what a card's would: the block on the page itself, with
// no card. The page says every error in one place of its own, at its top (`onRefused`), and its own
// Continue sends the key form too (`formId`). A key under 24 characters is refused.
export default function ConnectApiKeySetup() {
  const [refused, setRefused] = useState<string | null>(null);
  const [connected, setConnected] = useState<{
    provider: string;
    last: string;
  } | null>(null);
  return (
    <div {...stylex.props(layout.page)}>
      <Heading level={1} size="lg">
        Which AI should your team use?
      </Heading>
      {refused !== null && (
        <Alert variant="destructive">
          <AlertTitle>The key was not connected</AlertTitle>
          <AlertDescription>{refused}</AlertDescription>
        </Alert>
      )}
      <ConnectApiKey
        style={layout.block}
        aria-label="AI provider"
        providers={providers}
        columns={3}
        connected={connected}
        formId={FORM}
        onConnect={async ({ provider, key }) => {
          setRefused(null);
          if (key.length < 24) {
            throw new Error("The provider refused this key: it is too short.");
          }
          setConnected({ provider, last: key.slice(-4) });
        }}
        onRefused={setRefused}
      />
      {connected === null && (
        <Button type="submit" form={FORM}>
          Continue
        </Button>
      )}
    </div>
  );
}
