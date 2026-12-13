import { Navigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useSession } from "./useSession.ts";

export function LoginPage() {
  const { t } = useTranslation();
  const { session, loading, signIn } = useSession();

  if (!loading && session !== null) {
    return <Navigate to="/jobs" replace />;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900">job-agent</h1>
      <p className="text-slate-500">{t("login.tagline")}</p>
      <button
        onClick={signIn}
        className="rounded-lg bg-slate-900 px-6 py-3 font-medium text-white hover:bg-slate-700"
      >
        {t("login.button")}
      </button>
    </main>
  );
}
