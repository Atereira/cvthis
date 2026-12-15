import { useTranslation } from "react-i18next";
import { TailorPanel } from "./TailorPanel.tsx";
import type { Suggestion } from "./types.ts";

function scoreColor(score: number | null): string {
  if (score === null) {
    return "bg-slate-300";
  }
  if (score >= 7) {
    return "bg-emerald-600";
  }
  if (score >= 5) {
    return "bg-amber-500";
  }
  return "bg-slate-500";
}

export function JobCard({ job }: { job: Suggestion }) {
  const { t } = useTranslation();

  return (
    <li className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ${scoreColor(job.score)}`}
      >
        {job.score ?? "–"}
      </div>

      <div className="flex-1">
        <a href={job.url} target="_blank" rel="noreferrer" className="font-semibold text-slate-900 hover:underline">
          {job.title}
        </a>
        <p className="text-sm text-slate-500">
          {job.company} · {job.location ?? t("jobs.remote")}
        </p>

        {job.summary !== null && <p className="mt-2 text-sm leading-relaxed text-slate-700">{job.summary}</p>}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(job.matched ?? []).map((skill) => (
            <span key={skill} className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
              ✓ {skill}
            </span>
          ))}
          {(job.missing ?? []).map((skill) => (
            <span key={skill} className="rounded-full bg-rose-50 px-2 py-0.5 text-xs text-rose-700">
              {skill}
            </span>
          ))}
        </div>

        <TailorPanel jobId={job.jobId} />
      </div>
    </li>
  );
}
