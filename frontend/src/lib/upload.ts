import { ApiError } from "./api-client.ts";
import { env } from "./env.ts";

export type PresignedForm = {
  url: string;
  fields: Record<string, string>;
};

function uploadAddress(formUrl: string): string {
  if (env.VITE_S3_PROXY_PATH === undefined) {
    return formUrl;
  }

  const url = new URL(formUrl);
  return `${env.VITE_S3_PROXY_PATH}${url.pathname}`;
}

export async function uploadToStorage(form: PresignedForm, file: File): Promise<void> {
  const formData = new FormData();
  for (const [name, value] of Object.entries(form.fields)) {
    formData.append(name, value);
  }
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch(uploadAddress(form.url), { method: "POST", body: formData });
  } catch {
    throw new ApiError(0, "UPLOAD_FAILED");
  }

  if (!response.ok) {
    const answer = await response.text();
    if (answer.includes("EntityTooLarge")) {
      throw new ApiError(response.status, "CV_TOO_LARGE");
    }
    throw new ApiError(response.status, "UPLOAD_FAILED");
  }
}
