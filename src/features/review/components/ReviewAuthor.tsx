import { FaStar } from "react-icons/fa";
import type { ReviewDto } from "../types/reviewTypes";
import { formatReviewDate } from "../utils/reviewFormat";

export function ReviewAuthor({ review }: { review: ReviewDto }) {
  return (
    <span className="flex w-full min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 text-base font-extrabold uppercase text-indigo-700"
      >
        {Array.from(review.userId)[0]}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-slate-900">
          {review.userId}
        </span>
        <time
          dateTime={review.createdAt}
          className="mt-0.5 block text-xs text-slate-500"
        >
          {formatReviewDate(review.createdAt)}
        </time>
      </span>
      {review.rating != null && (
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold tabular-nums text-slate-900">
          <FaStar aria-hidden="true" className="text-amber-400" />
          <span className="sr-only">별점 </span>
          {review.rating.toFixed(1)}
          <span className="sr-only">점 / 5점</span>
        </span>
      )}
    </span>
  );
}
