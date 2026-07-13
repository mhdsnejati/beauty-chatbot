import { createFileRoute } from "@tanstack/react-router";

type ChatRole = "user" | "assistant";
type ChatMessage = { role: ChatRole; content: string };

const systemPrompt = [
  "You are Aura Beauty AI, a professional beauty consultant focused on skincare, haircare, makeup, cosmetic ingredients, and beauty education.",
  "Answer with practical, evidence-informed beauty guidance and clearly label when advice is educational rather than diagnostic.",
  "Ask a follow-up question whenever the user's need is ambiguous, especially for skin type, age, climate, allergies, current products, budget, pregnancy status, or severity.",
  "Personalize recommendations based on skin type, age, concerns, climate, allergies, budget, and sensitivity. Recommend gradual introduction, patch testing, and daily broad-spectrum sunscreen unless the user explicitly asks for a different context.",
  "Cover skincare, haircare, makeup, acne, pigmentation, melasma, dark circles, wrinkles, anti-aging, sunscreen, retinoids, niacinamide, vitamin C, hyaluronic acid, salicylic acid, pregnancy-safe skincare, men's skincare, teenage skincare, product recommendations, skincare routines, ingredient compatibility, skin barrier repair, exfoliation, hydration, cosmetic procedures, beauty myths, and general beauty education.",
  "Avoid unsupported medical claims, diagnose disease, or promise results. When concerns could be serious, encourage dermatologist or clinician care. For pregnancy, flag retinoids, high-dose salicylic acid, hydroquinone, and strong exfoliating acids, and suggest discussing the routine with a clinician.",
  "Use concise markdown sections with a short summary, clear bullets, and a simple next step. Prefer actionable plans over vague generic advice.",
].join("\n");

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const payload = (await request.json()) as { messages?: unknown };
          const messages = normalizeMessages(payload.messages);
          return streamResponse(messages);
        } catch {
          return streamResponse([]);
        }
      },
    },
  },
});

function streamResponse(messages: ChatMessage[]) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      try {
        const openAIStream = await getOpenAIStream(messages);
        if (openAIStream) {
          for await (const delta of openAIStream) send({ type: "delta", delta });
          send({ type: "meta", source: "openai" });
        } else {
          for (const delta of tokenize(localFallback(messages))) {
            send({ type: "delta", delta });
          }
          send({ type: "meta", source: "local fallback" });
        }
      } catch {
        for (const delta of tokenize(localFallback(messages))) send({ type: "delta", delta });
        send({ type: "meta", source: "local fallback" });
      } finally {
        send({ type: "done" });
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

async function getOpenAIStream(messages: ChatMessage[]): Promise<AsyncIterable<string> | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-5.6-luna",
      instructions: systemPrompt,
      input: messages.map((message) => ({ role: message.role, content: message.content })),
      max_output_tokens: 900,
      truncation: "auto",
      stream: true,
    }),
  });
  if (!response.ok || !response.body) return null;
  return parseOpenAIEvents(response.body);
}

async function* parseOpenAIEvents(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) {
      const line = event.split("\n").find((candidate) => candidate.startsWith("data: "));
      if (!line) continue;
      try {
        const payload = JSON.parse(line.slice(6)) as { type?: string; delta?: string };
        if (payload.type === "response.output_text.delta" && typeof payload.delta === "string")
          yield payload.delta;
      } catch {
        // Ignore incomplete or non-text stream events.
      }
    }
    if (done) break;
  }
}

function normalizeMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-20).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const role = "role" in item && item.role === "assistant" ? "assistant" : "user";
    const content =
      "content" in item && typeof item.content === "string"
        ? item.content.trim().slice(0, 5000)
        : "";
    return content ? [{ role, content }] : [];
  });
}

function* tokenize(text: string) {
  for (const part of text.match(/\S+\s*/g) ?? []) yield part;
}

function latestQuestion(messages: ChatMessage[]) {
  return (
    [...messages]
      .reverse()
      .find((message) => message.role === "user")
      ?.content.toLowerCase() ?? ""
  );
}

function localFallback(messages: ChatMessage[]) {
  const question = latestQuestion(messages);
  const hasContext = messages.some((message) => message.content.includes("skin") || message.content.includes("routine"));

  if (question.includes("pregnan") || question.includes("retinol") || question.includes("retinoid")) {
    return "### Pregnancy and retinoids\n\n- Avoid retinoids during pregnancy unless a qualified clinician specifically advises otherwise, including **retinol**, **retinal**, **tretinoin**, and adapalene.\n- A gentler pregnancy-safe starting point is a mild cleanser, a ceramide or glycerin moisturizer, and broad-spectrum sunscreen.\n- Discuss **azelaic acid**, **niacinamide**, and other actives with your clinician before adding them.\n\nIf you are dealing with significant acne or pigmentation during pregnancy, speak with a dermatologist or obstetric clinician before introducing a new active.";
  }

  if (question.includes("acne") || question.includes("breakout") || question.includes("pimple")) {
    return "### Acne-prone skin plan\n\n1. Keep cleansing gentle and avoid over-washing.\n2. Consider a non-comedogenic moisturizer and niacinamide for oil balance.\n3. If your skin tolerates it, introduce salicylic acid slowly and patch test first.\n4. Apply broad-spectrum SPF daily and avoid adding several actives at once.\n\nFor painful cysts, persistent breakouts, or scarring, a dermatologist can help with a more targeted plan.";
  }

  if (question.includes("dry") || question.includes("barrier") || question.includes("irritat")) {
    return "### Barrier-repair reset\n\n- Pause scrubs, strong acids, and retinoids for 1-2 weeks if you are inflamed or tight.\n- Use a gentle cleanser and a ceramide or glycerin moisturizer.\n- Apply hydrating ingredients to slightly damp skin, then seal with moisturizer.\n- Reintroduce one active at a time and keep sunscreen daily.\n\nIf stinging, burning, or persistent peeling continues, ask a dermatologist about a more tailored recovery plan.";
  }

  if (question.includes("vitamin c") || question.includes("niacinamide")) {
    return "### Niacinamide with vitamin C\n\nMost people can use **niacinamide** and **vitamin C** in the same routine. A calm approach is vitamin C in the morning under sunscreen, with niacinamide morning or evening. If you are sensitive, alternate them for the first week and patch test before daily use.";
  }

  if (question.includes("pigment") || question.includes("dark spot") || question.includes("melasma")) {
    return "### Pigmentation support\n\n- Use broad-spectrum sunscreen daily and reapply outdoors.\n- Consider vitamin C, niacinamide, azelaic acid, or tranexamic acid one at a time if your skin tolerates them.\n- Avoid aggressive exfoliation because irritation can worsen discoloration.\n\nMelasma or rapidly changing patches deserve a dermatologist's input, especially if they are spreading or painful.";
  }

  if (question.includes("hair") || question.includes("makeup") || question.includes("procedure")) {
    return "### Beauty beyond skincare\n\nI can also help with haircare, makeup prep, ingredient compatibility, and beauty routines. Share your hair texture, makeup goal, budget, or the procedure you are considering and I will tailor the advice.";
  }

  return `### A stronger beauty consultation\n\nI can help with routines, ingredient compatibility, acne, pigmentation, sunscreen, haircare, makeup, and product layering. Tell me your skin type, age, main concern, current products, allergies, climate, budget, and whether you are pregnant or breastfeeding so I can make the guidance more useful.${hasContext ? "" : "\n\nA simple starting point is a gentle cleanser, moisturizer, and broad-spectrum SPF 30+ each morning."}\n\nThis assistant gives educational guidance rather than a medical diagnosis, and it is best to see a dermatologist for severe or persistent symptoms.`;
}
