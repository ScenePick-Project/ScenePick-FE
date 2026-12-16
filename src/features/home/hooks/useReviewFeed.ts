import { useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { getReviewList } from "@features/review/api/reviewApi.ts";
import type { ReviewSortBy } from "@features/review/types/reviewTypes.ts";
import { useHomeRecommendations } from "./useHomeRecommendations";

const BATCH_SIZE = 4;
const PER_TITLE = 3;

export function useReviewFeed(sortBy: ReviewSortBy) {
  const recommendations = useHomeRecommendations();
  const [limit, setLimit] = useState(BATCH_SIZE);
  const titles = recommendations.data?.contentList ?? [];
  const visible = titles.slice(0, limit);
  const queries = useQueries({
    queries: visible.map(({ contentId }) => ({
      queryKey: ["reviews", contentId, "feed", sortBy, PER_TITLE],
      queryFn: () => getReviewList(contentId, { size: PER_TITLE, sortBy }),
      staleTime: 60000,
      retry: false,
      refetchOnWindowFocus: false,
    })),
  });

  const items = queries.flatMap(({ data }, index) =>
    (data?.reviewList ?? []).map((review) => ({
      review,
      content: visible[index],
    })),
  );
  items.sort(
    ({ review: a }, { review: b }) =>
      (sortBy === "POPULAR" ? b.likeCount - a.likeCount : 0) ||
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      b.reviewId - a.reviewId,
  );

  const failed = queries.filter((query) => query.isError);
  return {
    items,
    loading:
      recommendations.isPending || queries.some((query) => query.isPending),
    error: recommendations.isError || failed.length > 0,
    retrying:
      recommendations.isFetching || failed.some((query) => query.isFetching),
    retry: () => {
      if (recommendations.isError) void recommendations.refetch();
      failed.forEach((query) => void query.refetch());
    },
    hasMore: limit < titles.length,
    loadMore: () => setLimit((count) => count + BATCH_SIZE),
    refresh: () => {
      setLimit(BATCH_SIZE);
      void recommendations.refetch();
    },
  };
}
