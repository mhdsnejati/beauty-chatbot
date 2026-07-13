import { motion } from "motion/react";

type MetricBarProps = {
  label: string;
  value: number;
  description?: string;
};

export function MetricBar({ label, value, description }: MetricBarProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.045] p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">{label}</p>
          {description ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
          {value}%
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: String(value) + "%" }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="progress-shine h-full rounded-full"
        />
      </div>
    </div>
  );
}
