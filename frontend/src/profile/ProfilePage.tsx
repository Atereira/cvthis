import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { AppHeader } from "../layout/AppHeader.tsx";
import { toErrorCode } from "../lib/error-code.ts";
import { CvReviewForm } from "./CvReviewForm.tsx";
import { useCvUpload } from "./useCvUpload.ts";

export function ProfilePage() {
  const { t } = useTranslation();
  const upload = useCvUpload();

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file !== undefined) {
      upload.mutate(file);
    }
    event.target.value = "";
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <AppHeader title={t("profile.title")} />

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-900">{t("profile.uploadTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("profile.uploadHint")}</p>
        <label className="mt-3 inline-block cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700">
          {t("profile.chooseFile")}
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            disabled={upload.isPending}
            onChange={handleFileChange}
          />
        </label>

        {upload.isPending && <p className="mt-3 text-sm text-slate-500">{t("profile.reading")}</p>}
        {upload.isError && <p className="mt-3 text-sm text-rose-700">{t(`errors.${toErrorCode(upload.error)}`)}</p>}
      </section>

      {upload.isSuccess && <CvReviewForm key={upload.submittedAt} parsed={upload.data} />}
    </main>
  );
}
