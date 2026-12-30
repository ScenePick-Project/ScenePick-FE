import { useQuery } from "@tanstack/react-query";
import {
  getContentRanking,
  type BrowseContent,
} from "@features/contentDetail/api/contentApi";

export function useTrending(filter: "ALL" | BrowseContent["contentType"]) {
  return useQuery({
    queryKey: ["content", "ranking", filter],
    queryFn: () => getContentRanking(filter === "ALL" ? undefined : filter),
    staleTime: 60_000,
    retry: false,
  });
}
