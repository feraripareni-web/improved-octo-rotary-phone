import { AgentChat } from "@/components/chat/AgentChat";

export function Sidebar() {
  return (
    <aside className="hidden w-[360px] shrink-0 border-l border-gray-100 bg-white lg:block">
      <AgentChat />
    </aside>
  );
}
