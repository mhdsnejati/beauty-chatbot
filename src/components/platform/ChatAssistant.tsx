import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  Check,
  Copy,
  Edit3,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MessageResponse } from "@/components/ai-elements/message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Role = "user" | "assistant";
type Message = { id: string; role: Role; content: string; createdAt: string; source?: string };
type Conversation = { id: string; title: string; messages: Message[]; updatedAt: string };
type Recognition = {
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  continuous: boolean;
  interimResults: boolean;
  lang: string;
};

const storageKey = "aura:chat-conversations:v3";
const suggestions = [
  "Build a simple routine for oily, acne-prone skin.",
  "Can I use niacinamide with vitamin C?",
  "Which ingredients should I avoid during pregnancy?",
  "How do I repair a damaged skin barrier?",
];
const welcome = (): Message => ({
  id: "welcome",
  role: "assistant",
  createdAt: new Date().toISOString(),
  source: "local",
  content:
    "Welcome to **Aura Beauty AI**. I can help with routines, ingredients, acne, pigmentation, sensitivity, sunscreen, and product layering. My guidance is educational and does not replace medical care.",
});
const emptyConversation: Conversation = {
  id: "empty-conversation",
  title: "New consultation",
  messages: [],
  updatedAt: "",
};

function newConversation(): Conversation {
  const now = new Date().toISOString();
  return {
    id: `conversation_${crypto.randomUUID?.() ?? Date.now()}`,
    title: "New consultation",
    messages: [welcome()],
    updatedAt: now,
  };
}
function readConversations(): Conversation[] {
  if (typeof window === "undefined") return [newConversation()];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "") as Conversation[];
    return parsed?.length ? parsed : [newConversation()];
  } catch {
    return [newConversation()];
  }
}
function time(value: string) {
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(
    new Date(value),
  );
}

export function ChatAssistant() {
  const [conversations, setConversations] = useState<Conversation[]>(readConversations);
  const [currentId, setCurrentId] = useState(() => readConversations()[0]?.id ?? "");
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const current =
    conversations.find((conversation) => conversation.id === currentId) ??
    conversations[0] ??
    emptyConversation;
  const messages = current.messages;
  const apiMessages = useMemo(
    () =>
      messages
        .filter((message) => message.id !== "welcome")
        .map(({ role, content }) => ({ role, content })),
    [messages],
  );

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(conversations));
  }, [conversations]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);
  useEffect(() => {
    const updateVoices = () => setVoices(window.speechSynthesis?.getVoices?.() ?? []);
    updateVoices();
    window.speechSynthesis?.addEventListener?.("voiceschanged", updateVoices);
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", updateVoices);
  }, []);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const updateCurrent = (updater: (conversation: Conversation) => Conversation) =>
    setConversations((all) =>
      all.map((conversation) =>
        conversation.id === current.id ? updater(conversation) : conversation,
      ),
    );
  const speak = (content: string) => {
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      content
        .replace(/[`#*_>-]/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );
    utterance.rate = speed;
    utterance.voice = voices.find((voice) => voice.name === selectedVoice) ?? null;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };
  const stopSpeech = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const send = async (text: string, baseMessages = apiMessages) => {
    const clean = text.trim();
    if (!clean || pending || !current) return;
    const user: Message = {
      id: `message_${crypto.randomUUID?.() ?? Date.now()}`,
      role: "user",
      content: clean,
      createdAt: new Date().toISOString(),
    };
    const assistant: Message = {
      id: `message_${crypto.randomUUID?.() ?? `${Date.now()}a`}`,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };
    const next = [...messages, user, assistant];
    updateCurrent((conversation) => ({
      ...conversation,
      title: conversation.messages.length <= 1 ? clean.slice(0, 34) : conversation.title,
      messages: next,
      updatedAt: new Date().toISOString(),
    }));
    setInput("");
    setPending(true);
    setEditingId(null);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...baseMessages, { role: "user", content: clean }] }),
      });
      if (!response.ok || !response.body)
        throw new Error("The assistant is unavailable right now.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      let source = "";
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) {
          const raw = event.split("\n").find((line) => line.startsWith("data: "));
          if (!raw) continue;
          const packet = JSON.parse(raw.slice(6)) as {
            type: string;
            delta?: string;
            source?: string;
          };
          if (packet.type === "delta") {
            answer += packet.delta ?? "";
            updateCurrent((conversation) => ({
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === assistant.id ? { ...message, content: answer } : message,
              ),
            }));
          }
          if (packet.type === "meta") source = packet.source ?? "";
        }
        if (done) break;
      }
      updateCurrent((conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === assistant.id ? { ...message, source: source || "AI assistant" } : message,
        ),
        updatedAt: new Date().toISOString(),
      }));
      if (answer) speak(answer);
    } catch {
      const fallback =
        "I could not complete that request right now. Keep the routine gentle, avoid introducing multiple new actives at once, use sunscreen every morning, and share your skin type and current routine so I can help with a safer next step.";
      updateCurrent((conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === assistant.id
            ? { ...message, content: fallback, source: "local fallback" }
            : message,
        ),
      }));
    } finally {
      setPending(false);
    }
  };

  const regenerate = (assistantId: string) => {
    const index = messages.findIndex((message) => message.id === assistantId);
    const userIndex = messages
      .slice(0, index)
      .map((message) => message.role)
      .lastIndexOf("user");
    if (index < 0 || userIndex < 0) return;
    const user = messages[userIndex];
    const history = messages
      .slice(0, userIndex)
      .filter((message) => message.id !== "welcome")
      .map(({ role, content }) => ({ role, content }));
    updateCurrent((conversation) => ({
      ...conversation,
      messages: conversation.messages.slice(0, userIndex),
    }));
    void send(user.content, history);
  };
  const editMessage = (message: Message) => {
    setInput(message.content);
    setEditingId(message.id);
  };
  const saveEdit = () => {
    const message = messages.find((item) => item.id === editingId);
    if (!message) return;
    const revised = input.trim();
    if (!revised) return;
    const index = messages.findIndex((item) => item.id === message.id);
    const history = messages
      .slice(0, index)
      .filter((item) => item.id !== "welcome")
      .map(({ role, content }) => ({ role, content }));
    updateCurrent((conversation) => ({
      ...conversation,
      messages: conversation.messages.slice(0, index),
    }));
    void send(revised, history);
  };
  const copy = async (message: Message) => {
    await navigator.clipboard?.writeText(message.content);
    setCopiedId(message.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };
  const toggleListening = () => {
    const SpeechRecognition =
      (
        window as unknown as {
          SpeechRecognition?: new () => Recognition;
          webkitSpeechRecognition?: new () => Recognition;
        }
      ).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => Recognition })
        .webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setInput(
        (value) =>
          value || "Voice input is not supported by this browser. Please type your question.",
      );
      return;
    }
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const instance = new SpeechRecognition();
    instance.continuous = false;
    instance.interimResults = false;
    instance.lang = navigator.language || "en-US";
    instance.onresult = (event) =>
      setInput((value) => `${value}${value ? " " : ""}${event.results[0][0].transcript}`);
    instance.onerror = () => setListening(false);
    instance.onend = () => setListening(false);
    recognition.current = instance;
    setListening(true);
    instance.start();
  };

  return (
    <div className="grid min-h-[calc(100vh-7rem)] gap-5 lg:grid-cols-[294px_minmax(0,1fr)]">
      <aside className="rounded-2xl p-4 premium-card lg:sticky lg:top-24 lg:h-[calc(100vh-7rem)]">
        <Button
          className="w-full rounded-xl bg-primary-gradient text-primary-foreground shadow-glow"
          onClick={() => {
            const next = newConversation();
            setConversations((all) => [next, ...all]);
            setCurrentId(next.id);
            setInput("");
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> New consultation
        </Button>
        <div className="my-5 academic-rule" />
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Conversation history
        </p>
        <div className="mt-3 max-h-52 space-y-1 overflow-y-auto lg:max-h-[36vh]">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => setCurrentId(conversation.id)}
              className={
                conversation.id === current.id
                  ? "w-full rounded-xl bg-primary/15 px-3 py-2 text-left text-sm text-primary"
                  : "w-full rounded-xl px-3 py-2 text-left text-sm text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
              }
            >
              {conversation.title}
            </button>
          ))}
        </div>
        <div className="my-5 academic-rule" />
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Suggested prompts
        </p>
        <div className="mt-3 space-y-2">
          {suggestions.map((question) => (
            <button
              key={question}
              type="button"
              disabled={pending}
              onClick={() => void send(question)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left text-xs leading-5 text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
            >
              {question}
            </button>
          ))}
        </div>
        <p className="mt-5 rounded-xl border border-primary/25 bg-primary/10 p-3 text-xs leading-5 text-muted-foreground">
          Educational guidance only. Seek medical care for severe acne, infection, allergic
          reaction, suspicious moles, or persistent rashes.
        </p>
      </aside>
      <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl premium-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-gradient text-primary-foreground">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold">AI Skincare Consultant</h1>
              <p className="text-xs text-muted-foreground">
                Session memory active - {messages.length} messages
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedVoice}
              onChange={(event) => setSelectedVoice(event.target.value)}
              className="max-w-28 rounded-lg border border-white/10 bg-white/[0.055] px-2 py-1.5 text-xs text-muted-foreground"
              aria-label="Voice selection"
            >
              <option value="">System voice</option>
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name}
                </option>
              ))}
            </select>
            <select
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="rounded-lg border border-white/10 bg-white/[0.055] px-2 py-1.5 text-xs text-muted-foreground"
              aria-label="Voice speed"
            >
              <option value="0.8">0.8x</option>
              <option value="1">1x</option>
              <option value="1.2">1.2x</option>
            </select>
            <button
              type="button"
              aria-label={
                voiceEnabled ? "Mute automatic voice playback" : "Unmute automatic voice playback"
              }
              title={
                voiceEnabled ? "Mute automatic voice playback" : "Unmute automatic voice playback"
              }
              onClick={() => {
                setVoiceEnabled((value) => !value);
                stopSpeech();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground"
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.article
                key={message.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={message.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[88%] rounded-2xl bg-primary-gradient px-4 py-3 text-sm text-primary-foreground shadow-glow"
                      : "max-w-[94%] rounded-2xl border border-white/10 bg-white/[0.055] px-4 py-3 text-sm shadow-glass"
                  }
                >
                  {editingId === message.id ? (
                    <div className="min-w-[260px]">
                      <Textarea
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        className="min-h-24 border-white/20 bg-black/15"
                      />
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" type="button" onClick={saveEdit}>
                          Save and regenerate
                        </Button>
                        <Button
                          size="sm"
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setEditingId(null);
                            setInput("");
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : message.role === "assistant" ? (
                    <MessageResponse className="prose prose-invert max-w-none text-sm leading-6">
                      {message.content || ""}
                    </MessageResponse>
                  ) : (
                    <p className="whitespace-pre-wrap leading-6">{message.content}</p>
                  )}
                  <div
                    className={
                      message.role === "user"
                        ? "mt-3 flex items-center justify-end gap-2 text-[11px] text-primary-foreground/75"
                        : "mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground"
                    }
                  >
                    <span>{time(message.createdAt)}</span>
                    {message.source ? <span>{message.source}</span> : null}
                    {message.content ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void copy(message)}
                          className="rounded p-1 transition hover:bg-white/10"
                          aria-label="Copy message"
                          title="Copy message"
                        >
                          {copiedId === message.id ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {message.role === "user" ? (
                          <button
                            type="button"
                            onClick={() => editMessage(message)}
                            className="rounded p-1 transition hover:bg-white/10"
                            aria-label="Edit message"
                            title="Edit message"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => speak(message.content)}
                              className="rounded p-1 transition hover:bg-white/10"
                              aria-label="Play message"
                              title="Play message"
                            >
                              <Play className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => regenerate(message.id)}
                              className="rounded p-1 transition hover:bg-white/10 disabled:opacity-40"
                              aria-label="Regenerate response"
                              title="Regenerate response"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </>
                    ) : null}
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
          {pending ? (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] px-4 py-3">
                <div className="flex items-center gap-1" aria-label="Assistant is typing">
                  <span className="typing-dot h-2 w-2 rounded-full bg-primary" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-primary" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-primary" />
                </div>
              </div>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>
        <form
          className="border-t border-white/10 bg-black/10 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about acne, ingredients, pregnancy safety, sunscreen, or routine layering..."
              className="min-h-16 flex-1 resize-none rounded-2xl border-white/10 bg-white/[0.055]"
              disabled={pending}
            />
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={toggleListening}
                className={
                  listening
                    ? "flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"
                    : "flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                }
                aria-label={listening ? "Stop listening" : "Start voice input"}
                title={listening ? "Stop listening" : "Start voice input"}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <Button
                type="submit"
                disabled={pending || !input.trim()}
                className="h-10 rounded-xl bg-primary-gradient px-4 text-primary-foreground shadow-glow"
              >
                <Send className="h-4 w-4" />
                <span className="sr-only">Send</span>
              </Button>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Enter to send - Shift+Enter for a new line</span>
            {speaking ? (
              <button
                type="button"
                onClick={() =>
                  window.speechSynthesis?.paused
                    ? window.speechSynthesis.resume()
                    : window.speechSynthesis.pause()
                }
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <Pause className="h-3.5 w-3.5" /> Pause voice
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const last = [...messages]
                    .reverse()
                    .find((message) => message.role === "assistant");
                  if (last) speak(last.content);
                }}
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Replay voice
              </button>
            )}
            <button
              type="button"
              onClick={stopSpeech}
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" /> Stop
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
