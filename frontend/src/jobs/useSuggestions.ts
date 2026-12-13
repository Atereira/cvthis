import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../lib/api-client.ts";
import { useSession } from "../auth/useSession.ts";
import { suggestionsResponseSchema } from "./types.ts";

export function useSuggestions() {
  const { session } = useSession();
  const accessToken = session?.access_token;

  return useQuery({
    queryKey: ["suggestions", session?.user.id],
    enabled: accessToken !== undefined,
    queryFn: async () => {
      if (accessToken === undefined) {
        throw new Error("NOT_SIGNED_IN");
      }
      const body = await apiGet("/suggestions", accessToken);
      const parsed = suggestionsResponseSchema.parse(body);
      return parsed.suggestions;
    },
  });
}
