// A large palette a spec drives (tests/command.spec.ts): open from the start, its 22 actions, and
// `window.commandScript` to show it loading, as a server's search does, so a spec can hold it
// still across many, few and no results and while it waits.
"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
} from "@grasp-os/ui/components/command";
import type { CommandItems } from "@grasp-os/ui/components/command";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    commandScript?: { loading: (loading: boolean) => void };
  }
}

const commands: CommandItems = Array.from({ length: 22 }, (_, n) => ({
  value: `action-${n + 1}`,
  label: `Action ${n + 1}`,
}));

export default function CommandScript() {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    window.commandScript = { loading: setLoading };
    return () => {
      delete window.commandScript;
    };
  }, []);
  return (
    <CommandDialog
      aria-label="Find an action"
      size="lg"
      shortcut={null}
      trigger={null}
      open={open}
      onOpenChange={setOpen}
      items={commands}
      loading={loading}
    >
      <CommandInput />
      <CommandEmpty />
      <CommandList />
    </CommandDialog>
  );
}
