import { useMutation } from "@tanstack/react-query";
import { useSession } from "../auth/useSession.ts";
import { ApiError, apiPost } from "../lib/api-client.ts";
import { tailorResponseSchema, type TailorResponse } from "./types.ts";

export function useTailorCv(jobId: number) {
  const { session } = useSession();
  const accessToken = session?.access_token;

  return useMutation({
    mutationFn: async (): Promise<TailorResponse> => {
      if (accessToken === undefined) {
        throw new ApiError(401, "UNAUTHORIZED");
      }
      const body = await apiPost(`/suggestions/${jobId}/tailor`, accessToken);
      return tailorResponseSchema.parse(body);
    },
  });
}
