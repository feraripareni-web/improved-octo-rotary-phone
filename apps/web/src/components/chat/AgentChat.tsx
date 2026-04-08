"use client";

import { useState } from "react";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { useAgentChat } from "@/hooks/useAgentChat";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function AgentChat() {
  const { messages, send, isStreaming, agentError } = useAgentChat();
  const [input, setInput] = useState("");

  const showThinking =
    isStreaming &&
    messages.length > 0 &&
    messages[messages.length - 1]?.role === "user";

  return (
    <div className="flex h-full min-h-[520px] flex-col border-l border-gray-100">
      <div className="border-b border-gray-100 px-4 py-3">
        <p className="text-sm font-medium text-gray-900">Snowball Agent</p>
        <p className="text-xs text-gray-500">Arc Testnet · hybrid RWA yield</p>
        {agentError && <p className="mt-1 text-xs text-amber-600">{agentError}</p>}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="text-sm text-gray-500">Ask about portfolio, risk, or vault operations.</p>
        )}
        {messages.map((m, i) => (
          <ChatMessage key={i} message={m} />
        ))}
        {showThinking && (
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <p className="text-xs text-gray-400">thinking…</p>
          </div>
        )}
      </div>
      <div className="border-t border-gray-100 p-3">
        <div className="flex gap-2">
          <textarea
            className="min-h-[72px] flex-1 resize-none rounded-md border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Message the agent…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (input.trim()) {
                  void send(input.trim());
                  setInput("");
                }
              }
            }}
          />
          <Button
            className="self-end"
            onClick={() => {
              if (input.trim()) {
                void send(input.trim());
                setInput("");
              }
            }}
            disabled={isStreaming}
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
