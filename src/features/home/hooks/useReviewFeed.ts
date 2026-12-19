import { useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { getReviewList } from "@features/review/api/reviewApi.ts";
import type { ReviewSortBy } from "@features/review/types/reviewTypes.ts";
import { useHomeRecommendations } from "./useHomeRecommendations";

const BATCH_SIZE = 4;
const PER_TITLE = 3;

export function useReviewFeed(
  sortBy: ReviewSortBy,
  batchSize = BATCH_SIZE,
  perTitle = PER_TITLE,
) {
  const recommendations = useHomeRecommendations();
  const [limit, setLimit] = useState(batchSize);
  const titles = recommendations.data?.contentList ?? [];
  const visible = titles.slice(0, limit);
  const queries = useQueries({
    queries: visible.map(({ contentId }) => ({
      queryKey: ["reviews", contentId, "feed", sortBy, perTitle],
      queryFn: () => getReviewList(contentId, { size: perTitle, sortBy }),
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
    loadMore: () => setLimit((count) => count + batchSize),
    refresh: () => {
      setLimit(batchSize);
      void recommendations.refetch();
    },
  };
}
