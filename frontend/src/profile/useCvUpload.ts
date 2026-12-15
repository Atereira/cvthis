import { useMutation } from "@tanstack/react-query";
import { useSession } from "../auth/useSession.ts";
import { ApiError, apiPost } from "../lib/api-client.ts";
import { uploadToStorage } from "../lib/upload.ts";
import { parsedCvSchema, uploadFormResponseSchema, type ParsedCv } from "./types.ts";

export function useCvUpload() {
  const { session } = useSession();
  const accessToken = session?.access_token;

  return useMutation({
    mutationFn: async (file: File): Promise<ParsedCv> => {
      if (accessToken === undefined) {
        throw new ApiError(401, "UNAUTHORIZED");
      }

      const formBody = await apiPost("/profile/cv/upload-form", accessToken);
      const form = uploadFormResponseSchema.parse(formBody);

      if (file.size > form.maxBytes) {
        throw new ApiError(413, "CV_TOO_LARGE");
      }

      await uploadToStorage(form.upload, file);

      const parsedBody = await apiPost("/profile/cv/parse", accessToken);
      return parsedCvSchema.parse(parsedBody);
    },
  });
}
