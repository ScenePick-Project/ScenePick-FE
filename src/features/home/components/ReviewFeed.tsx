import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiEyeOff,
  FiFilm,
  FiHeart,
  FiMusic,
  FiRefreshCw,
} from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import { Button } from "@components/ui/Button.tsx";
import { ReviewDetailModal } from "@features/review/components/ReviewDetailModal.tsx";
import { formatReviewDate } from "@features/review/utils/reviewFormat.ts";
import type {
  ReviewDto,
  ReviewSortBy,
} from "@features/review/types/reviewTypes.ts";
import type { HomeContent } from "../types/homeTypes";
import { useReviewFeed } from "../hooks/useReviewFeed";

function FeedCard({
  content,
  review,
  onOpen,
}: {
  content: HomeContent;
  review: ReviewDto;
  onOpen: () => void;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <article className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md sm:gap-6 sm:p-6">
      <Link
        to={`/content/${content.contentId}`}
        aria-label={`${content.title} 작품 상세 보기`}
        className="group w-20 shrink-0 self-start rounded-xl sm:w-32"
      >
        <span className="grid aspect-[2/3] place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-400">
          {content.posterImageUrl && !broken ? (
            <img
              src={content.posterImageUrl}
              loading="lazy"
              alt=""
              onError={() => setBroken(true)}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <FiFilm size={24} />
          )}
        </span>
        <span className="mt-3 flex items-center justify-center gap-1 text-xs font-bold text-slate-600 group-hover:text-primary">
          작품 보기 <FiArrowUpRight />
        </span>
      </Link>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 flex-col items-start rounded-lg text-left"
      >
        <span className="flex w-full items-center justify-between gap-2 text-xs text-slate-500">
          {content.contentType === "MOVIE" ? "영화" : "드라마"}
          {review.rating != null && (
            <span className="flex items-center gap-1 font-bold text-slate-800">
              <FaStar className="text-amber-400" aria-label="별점" />
              {review.rating.toFixed(1)}
            </span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 break-words text-lg font-extrabold text-slate-900 sm:text-xl">
          {content.title}
        </span>
        {review.isSpoiler ? (
          <span className="my-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-5 text-sm font-bold text-slate-600">
            <FiEyeOff />
            스포일러 보기
          </span>
        ) : (
          <>
            <span className="my-3 line-clamp-3 whitespace-pre-line break-words text-sm leading-6 text-slate-700">
              {review.reviewBody}
            </span>
            <span className="mb-3 flex flex-wrap gap-2 text-xs font-bold text-primary">
              {review.trackId && (
                <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-1">
                  <FiMusic />
                  음악
                </span>
              )}
              {review.youtubeId && (
                <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-1">
                  <FiFilm />
                  장면
                </span>
              )}
            </span>
          </>
        )}
        <span className="mt-auto flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="min-w-0">
            <span className="block truncate font-bold text-slate-800">
              {review.userId}
            </span>
            <time dateTime={review.createdAt}>
              {formatReviewDate(review.createdAt)}
            </time>
          </span>
          <span className="flex items-center gap-1">
            <FiHeart aria-label="좋아요" />
            {review.likeCount}
          </span>
        </span>
        <span className="sr-only">리뷰 상세 보기</span>
      </button>
    </article>
  );
}

export default function ReviewFeed() {
  const [sort, setSort] = useState<ReviewSortBy>("LATEST");
  const [selected, setSelected] = useState<number | null>(null);
  const feed = useReviewFeed(sort);
  return (
    <section className="space-y-6 py-8" aria-label="리뷰 피드">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">리뷰 피드</h1>
        <div className="flex rounded-full bg-slate-100 p-1 text-sm font-bold">
          {(["LATEST", "POPULAR"] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={sort === value}
              onClick={() => setSort(value)}
              className="rounded-full px-5 py-2 text-slate-600 aria-pressed:bg-primary aria-pressed:text-white"
            >
              {value === "LATEST" ? "최신순" : "인기순"}
            </button>
          ))}
        </div>
      </header>
      {feed.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-amber-50 p-4 text-sm"
        >
          {feed.items.length
            ? "일부 작품의 리뷰를 불러오지 못했어요."
            : "리뷰를 불러오지 못했어요."}
          <Button
            variant="outline"
            disabled={feed.retrying}
            onClick={feed.retry}
          >
            다시 시도
          </Button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {feed.items.map(({ content, review }) => (
          <FeedCard
            key={review.reviewId}
            content={content}
            review={review}
            onOpen={() => setSelected(review.reviewId)}
          />
        ))}
      </div>
      {feed.loading ? (
        <p role="status" className="py-8 text-center">
          리뷰를 불러오고 있어요…
        </p>
      ) : (
        <div className="space-y-4 text-center">
          {!feed.items.length && !feed.error && (
            <p role="status" className="py-8 text-slate-600">
              지금 확인한 추천 작품에는 아직 리뷰가 없어요.
            </p>
          )}
          {feed.hasMore ? (
            <Button variant="outline" onClick={feed.loadMore}>
              다른 작품 리뷰 더 보기
            </Button>
          ) : (
            !feed.error && (
              <Button
                variant="outline"
                onClick={feed.refresh}
                disabled={feed.retrying}
              >
                <FiRefreshCw className="mr-2" />새 추천 작품으로 바꾸기
              </Button>
            )
          )}
        </div>
      )}
      <ReviewDetailModal
        open={selected !== null}
        reviewId={selected}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
