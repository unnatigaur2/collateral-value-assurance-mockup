import { Inbox, type DemoState } from "../../../components/inbox.tsx";

const STATES: DemoState[] = ["loading", "empty", "error"];

// ?state=loading, empty or error shows that state for review.
export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }): Promise<React.JSX.Element> {
  const { state } = await searchParams;
  return <Inbox key={state} initial={STATES.find((s) => s === state) ?? "normal"} />;
}
