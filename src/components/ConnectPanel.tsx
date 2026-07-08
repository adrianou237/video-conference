import { useState } from "react";
import { motion } from "framer-motion";
import { Check, ClipboardPaste, Copy, Loader2, PhoneCall, PhoneIncoming } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { copyToClipboard } from "@/utils/format";
import type { SignalPayload } from "@/types";

/** Encode a signal payload as a compact, copy/paste-safe base64 string. */
export function encodeSignal(payload: SignalPayload): string {
  return btoa(encodeURIComponent(JSON.stringify(payload)));
}

/** Decode a pasted connection code back into a SignalPayload, or null if invalid. */
export function decodeSignal(code: string): SignalPayload | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(atob(code.trim())));
    if (parsed && typeof parsed.sdp === "string" && Array.isArray(parsed.candidates)) {
      return parsed as SignalPayload;
    }
    return null;
  } catch {
    return null;
  }
}

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[11px] font-semibold text-white/70">
      {n}
    </span>
  );
}

function CopyField({ value, placeholder }: { value: string; placeholder: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="relative">
      <Textarea readOnly value={value} placeholder={placeholder} className="pr-11" rows={5} />
      {value && (
        <Button
          variant="ghost"
          size="icon"
          onClick={handleCopy}
          className="absolute right-2 top-2 h-7 w-7 rounded-lg bg-white/[0.06]"
          aria-label="Copy connection code"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      )}
    </div>
  );
}

interface ConnectPanelProps {
  localSignal: SignalPayload | null;
  isGatheringIce: boolean;
  onCreateOffer: () => void;
  onCreateAnswer: (remoteOffer: SignalPayload) => void;
  onAcceptAnswer: (remoteAnswer: SignalPayload) => void;
  onDone?: () => void;
}

export function ConnectPanel({
  localSignal,
  isGatheringIce,
  onCreateOffer,
  onCreateAnswer,
  onAcceptAnswer,
  onDone,
}: ConnectPanelProps) {
  const [pastedOffer, setPastedOffer] = useState("");
  const [pastedAnswer, setPastedAnswer] = useState("");
  const [offerError, setOfferError] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [hasStartedOffer, setHasStartedOffer] = useState(false);
  const [hasGeneratedAnswer, setHasGeneratedAnswer] = useState(false);

  const localCode = localSignal ? encodeSignal(localSignal) : "";

  function handleGenerateAnswer() {
    const decoded = decodeSignal(pastedOffer);
    if (!decoded || decoded.type !== "offer") {
      setOfferError("That doesn't look like a valid connection code. Double-check you copied the whole thing.");
      return;
    }
    setOfferError(null);
    setHasGeneratedAnswer(true);
    onCreateAnswer(decoded);
  }

  function handleAcceptAnswer() {
    const decoded = decodeSignal(pastedAnswer);
    if (!decoded || decoded.type !== "answer") {
      setAnswerError("That doesn't look like a valid connection code. Double-check you copied the whole thing.");
      return;
    }
    setAnswerError(null);
    onAcceptAnswer(decoded);
    onDone?.();
  }

  return (
    <Tabs defaultValue="start" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="start" className="gap-1.5">
          <PhoneCall className="h-3.5 w-3.5" /> Start a call
        </TabsTrigger>
        <TabsTrigger value="join" className="gap-1.5">
          <PhoneIncoming className="h-3.5 w-3.5" /> Join a call
        </TabsTrigger>
      </TabsList>

      {/* ---------------- Caller flow ---------------- */}
      <TabsContent value="start" className="space-y-4">
        <div className="flex items-start gap-2.5">
          <StepBadge n={1} />
          <div className="flex-1 space-y-2">
            <p className="text-sm text-white/85">Generate a connection code and send it to the other computer.</p>
            {!hasStartedOffer ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setHasStartedOffer(true);
                  onCreateOffer();
                }}
              >
                Generate connection code
              </Button>
            ) : isGatheringIce && !localCode ? (
              <div className="flex items-center gap-2 text-xs text-mist/60">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Gathering network info…
              </div>
            ) : (
              <CopyField value={localCode} placeholder="Your connection code will appear here…" />
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <StepBadge n={2} />
          <div className="flex-1 space-y-2">
            <p className="text-sm text-white/85">Paste the code the other computer sends back.</p>
            <Textarea
              value={pastedAnswer}
              onChange={(e) => setPastedAnswer(e.target.value)}
              placeholder="Paste their connection code here…"
              rows={5}
            />
            {answerError && <p className="text-xs text-danger">{answerError}</p>}
            <Button variant="outline" size="sm" onClick={handleAcceptAnswer} disabled={!pastedAnswer.trim()}>
              Connect
            </Button>
          </div>
        </div>
      </TabsContent>

      {/* ---------------- Callee flow ---------------- */}
      <TabsContent value="join" className="space-y-4">
        <div className="flex items-start gap-2.5">
          <StepBadge n={1} />
          <div className="flex-1 space-y-2">
            <p className="text-sm text-white/85">Paste the connection code you received.</p>
            <Textarea
              value={pastedOffer}
              onChange={(e) => setPastedOffer(e.target.value)}
              placeholder="Paste their connection code here…"
              rows={5}
            />
            {offerError && <p className="text-xs text-danger">{offerError}</p>}
            {!hasGeneratedAnswer && (
              <Button variant="primary" size="sm" onClick={handleGenerateAnswer} disabled={!pastedOffer.trim()}>
                Generate answer code
              </Button>
            )}
          </div>
        </div>

        {hasGeneratedAnswer && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2.5">
            <StepBadge n={2} />
            <div className="flex-1 space-y-2">
              <p className="text-sm text-white/85">Send this answer code back to the caller.</p>
              {isGatheringIce && !localCode ? (
                <div className="flex items-center gap-2 text-xs text-mist/60">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Gathering network info…
                </div>
              ) : (
                <>
                  <CopyField value={localCode} placeholder="Your answer code will appear here…" />
                  <Button variant="outline" size="sm" onClick={onDone} className="gap-1.5">
                    <ClipboardPaste className="h-3.5 w-3.5" /> I've sent it — go to call
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </TabsContent>

      <div className="mt-5 flex items-center gap-2 rounded-xl bg-white/[0.03] p-3">
        <Badge variant="info">Tip</Badge>
        <p className="text-xs text-mist/60">
          Both computers must be on the same network. No server or account is required — codes are exchanged directly.
        </p>
      </div>
    </Tabs>
  );
}
