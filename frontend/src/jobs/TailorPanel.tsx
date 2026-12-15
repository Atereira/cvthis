import { useTranslation } from "react-i18next";
import { toErrorCode } from "../lib/error-code.ts";
import { storageAddress } from "../lib/upload.ts";
import { useTailorCv } from "./useTailorCv.ts";

export function TailorPanel({ jobId }: { jobId: number }) {
  const { t } = useTranslation();
  const tailor = useTailorCv(jobId);

  return (
    <div className="mt-3">
      <div className="flex items-center gap-3">
        <button
          onClick={() => tailor.mutate()}
          disabled={tailor.isPending}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-50"
        >
          {t("jobs.tailor")}
        </button>
        {tailor.isPending && <span className="text-sm text-slate-500">{t("jobs.tailoring")}</span>}
        {tailor.isSuccess && (
          <a
            href={storageAddress(tailor.data.downloadUrl)}
            download={tailor.data.fileName}
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            {t("jobs.download")}
          </a>
        )}
      </div>

      {tailor.isError && <p className="mt-2 text-sm text-rose-700">{t(`errors.${toErrorCode(tailor.error)}`)}</p>}

      {tailor.isSuccess && tailor.data.changes.length > 0 && (
        <div className="mt-2 text-sm text-slate-700">
          <p className="font-semibold">{t("jobs.changesTitle")}</p>
          <ul className="list-disc pl-5">
            {tailor.data.changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </div>
      )}

      {tailor.isSuccess && tailor.data.removed.length > 0 && (
        <div className="mt-2 text-sm text-amber-700">
          <p className="font-semibold">{t("jobs.removedTitle")}</p>
          <ul className="list-disc pl-5">
            {tailor.data.removed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
