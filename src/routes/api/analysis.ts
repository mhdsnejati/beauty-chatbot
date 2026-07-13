import { createFileRoute } from "@tanstack/react-router";
import type { AnalysisResult, AnalysisMetricKey } from "@/lib/skincare-records";

const metricKeys: AnalysisMetricKey[] = [
  "acne",
  "wrinkles",
  "redness",
  "pigmentation",
  "hydration",
  "oiliness",
  "pores",
  "sensitivity",
  "darkCircles",
];

const prompt = `You are Aura Beauty AI's non-diagnostic skin appearance assistant. Analyze only visible cosmetic indicators in the provided facial image. Never diagnose disease or make medical claims. Return JSON only with this exact shape:
{
  "skinType": "Dry|Oily|Combination|Normal|Sensitive",
  "estimatedAge": number,
  "confidence": number,
  "metrics": {"acne":0-100,"wrinkles":0-100,"redness":0-100,"pigmentation":0-100,"hydration":0-100,"oiliness":0-100,"pores":0-100,"sensitivity":0-100,"darkCircles":0-100},
  "recommendations": ["short actionable educational recommendation"]
}
Scores represent visible intensity except hydration, where higher is better. Include 3-4 gentle, evidence-based recommendations and advise professional care for concerning symptoms.`;

export const Route = createFileRoute("/api/analysis")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData();
        const image = form.get("image");
        if (!(image instanceof File) || !image.type.startsWith("image/")) {
          return Response.json(
            { error: "Please upload a JPG, PNG, or WebP image." },
            { status: 400 },
          );
        }
        if (image.size > 8 * 1024 * 1024) {
          return Response.json(
            { error: "Please choose an image smaller than 8 MB." },
            { status: 400 },
          );
        }

        try {
          const result = await analyzeWithVision(image);
          return Response.json(result ?? makeDemoResult(image.name));
        } catch (error) {
          console.error("analysis error", error);
          return Response.json(makeDemoResult(image.name));
        }
      },
    },
  },
});

async function analyzeWithVision(image: File): Promise<AnalysisResult | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
  const model = process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-5.6-luna";
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      instructions: prompt,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: "Assess this image using the required JSON format." },
            {
              type: "input_image",
              image_url: `data:${image.type};base64,${base64}`,
              detail: "low",
            },
          ],
        },
      ],
      max_output_tokens: 700,
      truncation: "auto",
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };
  const text =
    data.output_text ||
    data.output
      ?.flatMap((item) => item.content ?? [])
      .map((part) => part.text ?? "")
      .join("\n");
  return text ? parseResult(text) : null;
}

function parseResult(text: string): AnalysisResult | null {
  try {
    const candidate = JSON.parse(
      text.replace(/^```json\s*|\s*```$/g, ""),
    ) as Partial<AnalysisResult>;
    const skinType = ["Dry", "Oily", "Combination", "Normal", "Sensitive"].includes(
      candidate.skinType ?? "",
    )
      ? (candidate.skinType as AnalysisResult["skinType"])
      : null;
    if (!skinType || !candidate.metrics || !Array.isArray(candidate.recommendations)) return null;
    const metrics = Object.fromEntries(
      metricKeys.map((key) => [key, clamp(candidate.metrics?.[key])]),
    ) as AnalysisResult["metrics"];
    return {
      id: `analysis_${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
      skinType,
      estimatedAge: Math.round(clamp(candidate.estimatedAge, 18, 80)),
      confidence: Math.round(clamp(candidate.confidence)),
      metrics,
      recommendations: candidate.recommendations
        .filter((value): value is string => typeof value === "string")
        .slice(0, 4),
      source: "vision",
    };
  } catch {
    return null;
  }
}

function clamp(value: unknown, min = 0, max = 100) {
  return Math.max(min, Math.min(max, typeof value === "number" ? value : 50));
}

function makeDemoResult(fileName: string): AnalysisResult {
  const variation =
    [...fileName].reduce((total, character) => total + character.charCodeAt(0), 0) % 11;
  return {
    id: `analysis_${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    skinType: variation > 7 ? "Oily" : variation < 3 ? "Dry" : "Combination",
    estimatedAge: 24 + (variation % 6),
    confidence: 86 + (variation % 8),
    metrics: {
      acne: 23 + variation,
      wrinkles: 14 + (variation % 6),
      redness: 20 + (variation % 9),
      pigmentation: 28 + (variation % 8),
      hydration: 68 + (variation % 10),
      oiliness: 43 + variation,
      pores: 32 + (variation % 8),
      sensitivity: 24 + (variation % 7),
      darkCircles: 26 + (variation % 10),
    },
    recommendations: [
      "Use a gentle cleanser and barrier-supportive moisturizer consistently.",
      "Apply broad-spectrum SPF 30+ every morning and reapply outdoors.",
      "Introduce only one active ingredient at a time and patch test first.",
      "Seek dermatology care for painful acne, persistent irritation, or changing lesions.",
    ],
    source: "demo",
  };
}
