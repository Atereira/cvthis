import { useMutation } from "@tanstack/react-query";
import { useSession } from "../auth/useSession.ts";
import { ApiError, apiPut } from "../lib/api-client.ts";
import type { ParsedCv } from "./types.ts";

export function useSaveCv() {
  const { session } = useSession();
  const accessToken = session?.access_token;

  return useMutation({
    mutationFn: async (cv: ParsedCv) => {
      if (accessToken === undefined) {
        throw new ApiError(401, "UNAUTHORIZED");
      }
      await apiPut("/profile/cv", accessToken, cv);
    },
  });
}
