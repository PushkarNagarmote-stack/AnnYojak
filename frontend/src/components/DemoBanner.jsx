import { FlaskConical } from "lucide-react";

export function DemoBanner({ message }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-urgency-amber" aria-hidden="true" />
      <p>
        <span className="font-semibold">Demo Dataset:</span>{" "}
        {message ||
          "Displayed role profiles use seeded fictional Pune demo records stored in MongoDB."}
      </p>
    </div>
  );
}
