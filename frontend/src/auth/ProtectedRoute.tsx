import { Navigate, Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { useSession } from "./useSession.ts";

export function ProtectedRoute() {
  const { t } = useTranslation();
  const { session, loading } = useSession();

  if (loading) {
    return <p className="p-8 text-slate-500">{t("common.loading")}</p>;
  }

  if (session === null) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
