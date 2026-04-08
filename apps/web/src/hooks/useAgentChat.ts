"use client";

import { useCallback, useMemo, useRef, useState } from "react";

function getAgentUrl() {
  return process.env.NEXT_PUBLIC_AGENT_URL ?? "http://localhost:8000";
}

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

function randomId() {
  return `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}

export function useAgentChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const sessionId = useMemo(() => randomId(), []);
  const esRef = useRef<EventSource | null>(null);

  const send = useCallback(
    async (text: string) => {
      setAgentError(null);
      esRef.current?.close();
      setMessages((m) => [...m, { role: "user", content: text }]);
      setIsStreaming(true);

      try {
        const r = await fetch(`${getAgentUrl()}/agent/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, message: text }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = (await r.json()) as { reply?: string; tool_calls?: unknown[] };
        setMessages((m) => [...m, { role: "assistant", content: data.reply ?? "" }]);
      } catch {
        setAgentError("Agent unavailable");
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: "Agent unavailable — check that the Python API is running on port 8000.",
          },
        ]);
        setIsStreaming(false);
        return;
      }

      const url = `${getAgentUrl()}/agent/stream?session_id=${encodeURIComponent(sessionId)}`;
      try {
        const es = new EventSource(url);
        esRef.current = es;
        es.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(ev.data) as { chunk?: string; done?: boolean };
            if (parsed.chunk) {
              setMessages((m) => {
                const copy = [...m];
                const last = copy[copy.length - 1];
                if (last?.role === "assistant") {
                  copy[copy.length - 1] = {
                    role: "assistant",
                    content: (last.content ?? "") + parsed.chunk,
                  };
                }
                return copy;
              });
            }
            if (parsed.done) {
              es.close();
              setIsStreaming(false);
            }
          } catch {
            /* ignore */
          }
        };
        es.onerror = () => {
          es.close();
          setIsStreaming(false);
        };
      } catch {
        setIsStreaming(false);
      }
    },
    [sessionId],
  );

  return { messages, send, isStreaming, agentError, sessionId };
}
