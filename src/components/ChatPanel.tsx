import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/utils/format";
import type { ChatMessage } from "@/types";
import { cn } from "@/lib/utils";

export function ChatPanel({
  messages,
  onSend,
  disabled,
}: {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || disabled) return;
    onSend(text);
    setDraft("");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center border-b border-white/[0.06] px-4">
        <h2 className="font-display text-sm font-semibold text-white">Chat</h2>
      </div>

      <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="mt-8 text-center text-xs text-mist/40">
            Messages you send during the call will appear here.
          </p>
        )}
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex flex-col",
                message.author === "me" && "items-end",
                message.author === "system" && "items-center"
              )}
            >
              {message.author === "system" ? (
                <span className="rounded-full bg-white/[0.05] px-3 py-1 text-[11px] text-mist/50">
                  {message.text}
                </span>
              ) : (
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                    message.author === "me"
                      ? "bg-gradient-to-br from-aurora-violet to-[#5B3FE0] text-white rounded-br-md"
                      : "glass text-white/90 rounded-bl-md"
                  )}
                >
                  {message.text}
                </div>
              )}
              {message.author !== "system" && (
                <span className="mt-1 px-1 text-[10px] text-mist/40">{formatTime(message.timestamp)}</span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-2 border-t border-white/[0.06] p-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={disabled ? "Waiting for connection…" : "Type a message"}
          disabled={disabled}
          className="h-10 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-mist/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aurora-violet/50 disabled:opacity-50"
        />
        <Button type="submit" variant="primary" size="icon" disabled={disabled || !draft.trim()} aria-label="Send message">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
