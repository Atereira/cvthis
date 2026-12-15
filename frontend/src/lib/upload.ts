import { ApiError } from "./api-client.ts";
import { env } from "./env.ts";

export type PresignedForm = {
  url: string;
  fields: Record<string, string>;
};

export function storageAddress(storageUrl: string): string {
  if (env.VITE_S3_PROXY_PATH === undefined) {
    return storageUrl;
  }

  const url = new URL(storageUrl);
  return `${env.VITE_S3_PROXY_PATH}${url.pathname}${url.search}`;
}

export async function uploadToStorage(form: PresignedForm, file: File): Promise<void> {
  const formData = new FormData();
  for (const [name, value] of Object.entries(form.fields)) {
    formData.append(name, value);
  }
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch(storageAddress(form.url), { method: "POST", body: formData });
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
