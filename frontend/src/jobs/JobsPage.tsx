import { useTranslation } from "react-i18next";
import { useSession } from "../auth/useSession.ts";
import { toErrorCode } from "../lib/error-code.ts";
import { useSuggestions } from "./useSuggestions.ts";
import { JobCard } from "./JobCard.tsx";

export function JobsPage() {
  const { t } = useTranslation();
  const { session, signOut } = useSession();
  const suggestions = useSuggestions();

  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="mb-6 flex items-center gap-4">
        <h1 className="flex-1 text-2xl font-bold text-slate-900">{t("jobs.title")}</h1>
        <span className="text-sm text-slate-500">{session?.user.email}</span>
        <button onClick={signOut} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100">
          {t("jobs.signOut")}
        </button>
      </header>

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
