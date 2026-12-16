import { useQueries } from "@tanstack/react-query";
import { getReviewList } from "@features/review/api/reviewApi.ts";
import { useHomeRecommendations } from "./useHomeRecommendations";

const REVIEW_LIMIT = 10;
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function useTrending() {
  const home = useHomeRecommendations();
  const titles = home.data?.contentList.slice(0, 10) ?? [];
  const queries = useQueries({
    queries: titles.map(({ contentId }) => ({
      queryKey: ["reviews", contentId, "trending", REVIEW_LIMIT],
      queryFn: async () => {
        const { reviewList } = await getReviewList(contentId, {
          size: REVIEW_LIMIT,
          sortBy: "LATEST",
        });
        const cutoff = Date.now() - WEEK;
        // The local API returns Korean timestamps without a zone.
        const recent = reviewList
          .map(({ createdAt, likeCount }) => ({
            time: Date.parse(
              /Z$|[+-]\d\d:\d\d$/.test(createdAt)
                ? createdAt
                : createdAt + "+09:00",
            ),
            likeCount,
          }))
          .filter(({ time }) => time >= cutoff);
        return {
          count: recent.length,
          likes: recent.reduce((sum, review) => sum + review.likeCount, 0),
          latest: recent[0]?.time ?? 0,
        };
      },
      staleTime: 60000,
      retry: false,
    })),
  });
  const failed = queries.filter((q) => q.isError);
  const ranking = queries
    .flatMap(({ data }, index) =>
      data?.count ? [{ content: titles[index], ...data }] : [],
    )
    .sort(
      (a, b) =>
        b.likes - a.likes ||
        b.count - a.count ||
        b.latest - a.latest ||
        a.content.contentId - b.content.contentId,
    );

  return {
    ranking,
    loading: home.isPending || queries.some((q) => q.isPending),
    error: home.isError || failed.length > 0,
    retrying: home.isFetching || failed.some((q) => q.isFetching),
    retry: () => {
      if (home.isError) void home.refetch();
      failed.forEach((q) => void q.refetch());
    },
  };
}
