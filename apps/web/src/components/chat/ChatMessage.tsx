import { cn } from "@/lib/utils";
import type { ChatMessage as CM } from "@/hooks/useAgentChat";

export function ChatMessage({ message }: { message: CM }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[90%] rounded-lg px-3 py-2 text-sm",
          isUser ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900",
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
