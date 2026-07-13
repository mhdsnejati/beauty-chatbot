import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Radar, RadarChart, PolarAngleAxis, PolarGrid, ResponsiveContainer } from "recharts";
import { Camera, CheckCircle2, ImagePlus, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PlatformShell } from "@/components/platform/PlatformShell";
import { SectionHeader } from "@/components/platform/SectionHeader";
import { MetricBar } from "@/components/platform/MetricBar";
import {
  makeRecordId,
  mirrorAnalysisToCloud,
  saveLocalAnalysis,
  type AnalysisResult,
} from "@/lib/skincare-records";

export const Route = createFileRoute("/analysis")({
  head: () => ({
    meta: [
      { title: "Skin Analysis | Aura Beauty AI" },
      {
        name: "description",
        content:
          "Upload a facial image and receive structured, non-diagnostic skincare indicators.",
      },
    ],
  }),
  component: SkinAnalysisPage,
});

const metricMeta = {
  acne: ["Acne severity", "Visible congestion and breakout pattern"],
  wrinkles: ["Wrinkles", "Fine-line appearance"],
  redness: ["Redness", "Visible sensitivity signal"],
  pigmentation: ["Pigmentation", "Uneven tone appearance"],
  hydration: ["Hydration", "Higher indicates stronger surface hydration"],
  oiliness: ["Oiliness", "Sebum pattern across visible areas"],
  pores: ["Pore visibility", "Visible texture around the T-zone"],
  sensitivity: ["Sensitivity", "Appearance-based sensitivity signal"],
  darkCircles: ["Dark circles", "Under-eye tone variation"],
} as const;

function SkinAnalysisPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const radarData = useMemo(
    () =>
      result
        ? Object.entries(result.metrics).map(([key, value]) => ({
            label: metricMeta[key as keyof typeof metricMeta][0],
            value,
          }))
        : [],
    [result],
  );

  const selectFile = (nextFile?: File) => {
    if (!nextFile) return;
    if (!nextFile.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (nextFile.size > 8 * 1024 * 1024) {
      toast.error("Please choose an image smaller than 8 MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(nextFile);
    setPreview(URL.createObjectURL(nextFile));
    setResult(null);
  };

  const analyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    try {
      const form = new FormData();
      form.set("image", file);
      const response = await fetch("/api/analysis", { method: "POST", body: form });
      const payload = (await response.json()) as AnalysisResult & { error?: string };
      if (!response.ok || payload.error)
        throw new Error(payload.error || "We could not complete this analysis.");
      const finalResult = {
        ...payload,
        id: payload.id || makeRecordId("analysis"),
        createdAt: payload.createdAt || new Date().toISOString(),
        recommendations: payload.recommendations?.slice(0, 4) ?? [],
      };
      setResult(finalResult);
      saveLocalAnalysis(finalResult);
      void mirrorAnalysisToCloud(finalResult);
      toast.success(
        payload.source === "vision" ? "Vision analysis completed" : "Demo analysis completed",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <PlatformShell>
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-7xl">
          <SectionHeader
            eyebrow="Skin Analysis"
            title="A structured facial-skin profile, built for decisions rather than guesswork."
            body="Upload a clear, front-facing image. Aura provides appearance-based, non-diagnostic indicators and recommends professional care for medical concerns."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
            <section className="rounded-2xl p-5 premium-card">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-gradient text-primary-foreground shadow-glow">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold">Photo upload</h2>
                  <p className="text-sm text-muted-foreground">JPG, PNG, or WebP. Maximum 8 MB.</p>
                </div>
              </div>
              <label
                htmlFor="skin-image"
                className="mt-6 flex min-h-[342px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-primary/35 bg-white/[0.035] p-5 text-center transition hover:bg-white/[0.06] focus-within:ring-2 focus-within:ring-primary"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Selected image preview"
                    className="max-h-[310px] rounded-xl object-contain shadow-soft"
                  />
                ) : (
                  <>
                    <ImagePlus className="h-12 w-12 text-primary" />
                    <p className="mt-4 font-medium">Select a clear facial image</p>
                    <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                      Your image is only sent to the optional vision provider during analysis. The
                      demo mode uses no external image storage.
                    </p>
                  </>
                )}
                <input
                  id="skin-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => selectFile(event.target.files?.[0])}
                />
              </label>
              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>{file?.name ?? "No image selected"}</span>
                <span>{file ? `${Math.round(file.size / 1024)} KB` : "Private by design"}</span>
              </div>
              <Button
                className="mt-5 w-full rounded-2xl bg-primary-gradient text-primary-foreground shadow-glow"
                disabled={!file || isAnalyzing}
                onClick={analyze}
              >
                {isAnalyzing ? "Analyzing appearance..." : "Run skin analysis"}
                <Sparkles className="ml-2 h-4 w-4" />
              </Button>
            </section>

            <section className="rounded-2xl p-5 premium-card">
              <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.22em] text-primary">
                    Analysis results
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold">
                    {result ? `${result.skinType} skin profile` : "Awaiting an image"}
                  </h2>
                </div>
                <div className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary">
                  <ScanFace className="mb-2 h-5 w-5" />
                  {result ? `${result.confidence}% confidence` : "Structured indicators"}
                </div>
              </div>
              <AnimatePresence mode="wait">
                {isAnalyzing ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="grid gap-3 py-8 md:grid-cols-2"
                  >
                    {Array.from({ length: 8 }).map((_, index) => (
                      <div key={index} className="h-20 animate-pulse rounded-xl bg-white/[0.06]" />
                    ))}
                  </motion.div>
                ) : result ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5"
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Summary label="Skin type" value={result.skinType} />
                      <Summary label="Estimated skin age" value={`${result.estimatedAge}`} />
                      <Summary
                        label="Source"
                        value={result.source === "vision" ? "AI Vision" : "Private demo"}
                      />
                    </div>
                    <div className="mt-5 grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
                      <div className="h-[290px] rounded-2xl border border-white/10 bg-white/[0.035] p-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={radarData}>
                            <PolarGrid stroke="rgba(255,255,255,0.16)" />
                            <PolarAngleAxis
                              dataKey="label"
                              tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 10 }}
                            />
                            <Radar
                              dataKey="value"
                              stroke="#d7b86a"
                              fill="#d7b86a"
                              fillOpacity={0.28}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {Object.entries(result.metrics).map(([key, value]) => (
                          <MetricBar
                            key={key}
                            label={metricMeta[key as keyof typeof metricMeta][0]}
                            value={value}
                            description={metricMeta[key as keyof typeof metricMeta][1]}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                        <h3 className="font-display text-lg font-semibold">
                          Personalized next steps
                        </h3>
                      </div>
                      <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
                        {result.recommendations.map((recommendation) => (
                          <li key={recommendation} className="flex gap-2">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            {recommendation}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex min-h-[380px] flex-col items-center justify-center text-center"
                  >
                    <ShieldCheck className="h-10 w-10 text-primary" />
                    <p className="mt-4 font-medium">Analysis results will appear here</p>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                      Results include skin type, severity indicators, age estimate, confidence and
                      tailored education. They are not a medical diagnosis.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.045] p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold text-primary">{value}</p>
    </div>
  );
}
