import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { useSession } from "../auth/useSession.ts";

function linkClass({ isActive }: { isActive: boolean }): string {
  if (isActive) {
    return "font-semibold text-slate-900";
  }
  return "text-slate-500 hover:text-slate-900";
}

export function AppHeader({ title }: { title: string }) {
  const { t } = useTranslation();
  const { session, signOut } = useSession();

  return (
    <header className="mb-6">
      <div className="flex items-center gap-4">
        <h1 className="flex-1 text-2xl font-bold text-slate-900">{title}</h1>
        <span className="text-sm text-slate-500">{session?.user.email}</span>
        <button onClick={signOut} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100">
          {t("nav.signOut")}
        </button>
      </div>
      <nav className="mt-3 flex gap-4 text-sm">
        <NavLink to="/jobs" className={linkClass}>
          {t("nav.jobs")}
        </NavLink>
        <NavLink to="/profile" className={linkClass}>
          {t("nav.profile")}
        </NavLink>
      </nav>
    </header>
  );
}
