import { useTranslation } from "react-i18next";
import { AppHeader } from "../layout/AppHeader.tsx";
import { toErrorCode } from "../lib/error-code.ts";
import { useSuggestions } from "./useSuggestions.ts";
import { JobCard } from "./JobCard.tsx";

export function JobsPage() {
  const { t } = useTranslation();
  const suggestions = useSuggestions();

  return (
    <main className="mx-auto max-w-3xl p-6">
      <AppHeader title={t("jobs.title")} />

      {suggestions.isPending && <p className="text-slate-500">{t("jobs.loading")}</p>}

      {suggestions.isError && <p className="text-rose-700">{t(`errors.${toErrorCode(suggestions.error)}`)}</p>}

      {suggestions.isSuccess && suggestions.data.length === 0 && (
        <p className="text-slate-500">{t("jobs.empty")}</p>
      )}

      {suggestions.isSuccess && (
        <ul className="flex flex-col gap-3">
          {suggestions.data.map((job) => (
            <JobCard key={job.jobId} job={job} />
          ))}
        </ul>
      )}
    </main>
  );
}
