import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemStatusMark,
  ItemTitle,
} from "@grasp-os/ui/components/item";

const tasks = [
  {
    name: "Add your company's name",
    fact: "Shown on every invoice",
    done: true,
  },
  {
    name: "Connect a bank account",
    fact: "For payments in and out",
    done: true,
  },
  {
    name: "Invite your team",
    fact: "Each gets their own sign-in",
    done: false,
  },
] as const;

// A list of things to do, the ones done complete: the success edge with a soft glow inside it, a
// check after the words, and "done" said after the title, in the I18nProvider's words.
export default function ItemStatus() {
  return (
    <ItemGroup aria-label="Getting started">
      {tasks.map((task) => (
        <Item
          key={task.name}
          variant="outline"
          size="sm"
          status={task.done ? "complete" : undefined}
        >
          <ItemContent>
            <ItemTitle>{task.name}</ItemTitle>
            <ItemDescription>{task.fact}</ItemDescription>
          </ItemContent>
          <ItemStatusMark />
        </Item>
      ))}
    </ItemGroup>
  );
}
