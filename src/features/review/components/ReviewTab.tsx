import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { verifyChatIdentity } from "@features/chat/chatApi.ts";
import { Modal } from "@components/ui/Modal.tsx";
import { ReviewAuthor } from "./ReviewAuthor";
import {
  FiEdit3,
  FiPlay,
  FiEyeOff,
  FiHeart,
  FiMusic,
  FiChevronRight,
} from "react-icons/fi";
import { Button } from "@components/ui/Button.tsx";
import { ReviewCreateModal } from "@features/review/components/ReviewCreateModal.tsx";
import { ReviewDetailModal } from "@features/review/components/ReviewDetailModal.tsx";
import {
  useReviewList,
  useReviewTracks,
} from "@features/review/hooks/useReview.ts";
import type {
  ReviewDto,
  ReviewSortBy,
} from "@features/review/types/reviewTypes.ts";
import { getYoutubeThumbnailUrl } from "@features/review/utils/reviewFormat.ts";

interface ReviewTabProps {
  contentId: number;
  contentTitle?: string;
}

interface ReviewCardProps {
  review: ReviewDto;
  hideSpoilers: boolean;
  trackName?: string;
  onClick: (reviewId: number) => void;
}

const ReviewCard = ({
  review,
  hideSpoilers,
  trackName,
  onClick,
}: ReviewCardProps) => {
  const thumbnailUrl = getYoutubeThumbnailUrl(review.youtubeId);
  const hidden = review.isSpoiler && hideSpoilers;
  return (
    <button
      type="button"
      onClick={() => onClick(review.reviewId)}
      className="group flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-violet-300 hover:bg-violet-50/30 focus-visible:outline-violet-500 sm:p-6"
    >
      <ReviewAuthor review={review} />
      {hidden ? (
        <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-50 px-2 py-5 text-sm font-semibold text-slate-600">
          <FiEyeOff aria-hidden="true" /> 스포일러 포함 · 리뷰 보기
        </span>
      ) : (
        <span className="flex w-full items-start gap-4">
          <span className="line-clamp-3 min-w-0 flex-1 whitespace-pre-line text-[15px] leading-7 text-slate-800 [overflow-wrap:anywhere]">
            {review.isSpoiler && (
              <span className="mr-2 text-xs font-bold text-orange-700">
                스포일러
              </span>
            )}
            {review.reviewBody}
          </span>
          {thumbnailUrl && (
            <span className="relative grid aspect-video w-20 shrink-0 place-items-center overflow-hidden rounded-lg sm:w-28">
              <img
                src={thumbnailUrl}
                alt="리뷰 장면"
                className="absolute inset-0 size-full object-cover"
              />
              <span
                aria-hidden="true"
                className="relative grid size-5 place-items-center rounded-full bg-black/55 text-white sm:size-6"
              >
                <FiPlay className="ml-0.5 size-2.5 fill-current sm:size-3" />
              </span>
            </span>
          )}
        </span>
      )}
      <span className="mt-auto flex w-full items-center gap-3 text-xs font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <FiHeart
            aria-hidden="true"
            size={16}
            className={
              review.isLikedByCurrentUser ? "fill-rose-500 text-rose-500" : ""
            }
          />
          <span className="sr-only">좋아요 </span>
          {review.likeCount}
        </span>
        {!hidden && trackName && (
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-violet-700">
            <FiMusic aria-hidden="true" className="shrink-0" />
            <span className="truncate">{trackName}</span>
          </span>
        )}
        <FiChevronRight
          aria-hidden="true"
          className="ml-auto shrink-0 text-slate-400 group-hover:text-violet-600"
          size={18}
        />
      </span>
    </button>
  );
};

export const ReviewTab = ({ contentId, contentTitle }: ReviewTabProps) => {
  const location = useLocation();
  const user = useQuery({
    queryKey: ["user", "me", "chat"],
    queryFn: async () => (await verifyChatIdentity()).user ?? null,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: "always",
  });
  const isAuthenticated = user.isSuccess && !!user.data?.userId;
  const loginCheckFailed =
    user.isError &&
    !(axios.isAxiosError(user.error) && user.error.response?.status === 401);
  const loginUrl =
    "/login?redirect=" +
    encodeURIComponent(location.pathname + location.search + location.hash);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const writeButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const authActions = useRef<HTMLDivElement>(null);
  const showAuthModal = isModalOpen && !isAuthenticated;

  useEffect(() => {
    if (!showAuthModal) return;
    closeButton.current?.focus();
    return () => writeButton.current?.focus();
  }, [showAuthModal]);

  useEffect(() => {
    if (
      showAuthModal &&
      (!authActions.current?.contains(document.activeElement) ||
        document.activeElement?.matches(":disabled"))
    )
      closeButton.current?.focus();
  }, [showAuthModal, user.isError, user.isFetching]);
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(null);
  const [hideSpoilers, setHideSpoilers] = useState(true);
  const [sortBy, setSortBy] = useState<ReviewSortBy>("LATEST");
  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useReviewList(contentId, sortBy);

  const reviewList = useMemo(
    () => data?.pages.flatMap((page) => page.reviewList) ?? [],
    [data],
  );
  const trackIds = useMemo(
    () => [
      ...new Set(
        reviewList.flatMap((review) =>
          review.trackId ? [review.trackId] : [],
        ),
      ),
    ],
    [reviewList],
  );
  const { data: reviewTracks } = useReviewTracks(trackIds);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div
          role="group"
          aria-label="리뷰 정렬"
          className="flex items-center gap-3 text-sm"
        >
          {(["LATEST", "POPULAR"] as const).map((sort) => (
            <button
              key={sort}
              type="button"
              aria-pressed={sortBy === sort}
              onClick={() => setSortBy(sort)}
              className="py-2 font-semibold text-slate-500 hover:text-slate-800 aria-pressed:font-extrabold aria-pressed:text-slate-950"
            >
              {sort === "LATEST" ? "최신순" : "인기순"}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={hideSpoilers}
          onClick={() => setHideSpoilers((current) => !current)}
          className="inline-flex items-center gap-2 py-2 text-xs font-semibold text-slate-600 sm:ml-auto sm:mr-3 sm:text-sm"
        >
          스포일러 숨김
          <span
            aria-hidden="true"
            className={
              hideSpoilers
                ? "flex h-5 w-9 justify-end rounded-full bg-violet-600 p-0.5"
                : "flex h-5 w-9 rounded-full bg-slate-300 p-0.5"
            }
          >
            <span className="size-4 rounded-full bg-white shadow-sm" />
          </span>
        </button>
        <button
          type="button"
          ref={writeButton}
          disabled={user.isPending}
          onClick={() => setIsModalOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-violet-700 disabled:opacity-50 sm:w-auto"
        >
          <FiEdit3 aria-hidden="true" />
          {user.isPending ? "로그인 확인 중..." : "리뷰 작성"}
        </button>
      </div>
      <Modal
        open={showAuthModal}
        onClose={() => setIsModalOpen(false)}
        className="max-w-sm border border-[#e4dfec]"
        ariaLabel="리뷰 로그인 안내"
      >
        <div
          ref={authActions}
          className="p-6"
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const actions = event.currentTarget.querySelectorAll<HTMLElement>(
              "button:not(:disabled), a[href]",
            );
            const first = actions[0];
            const last = actions[actions.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first?.focus();
            }
          }}
        >
          <h3 className="mb-3 text-lg font-bold text-slate-900">
            리뷰 작성 안내
          </h3>
          {loginCheckFailed ? (
            <div
              role="status"
              className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800"
            >
              <p>
                로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.
              </p>
              <button
                type="button"
                disabled={user.isFetching}
                onClick={() => void user.refetch()}
                className="mt-3 font-bold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
              >
                {user.isFetching ? "확인 중…" : "로그인 상태 다시 확인"}
              </button>
            </div>
          ) : (
            <p className="text-sm text-slate-600">로그인해 주세요.</p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              ref={closeButton}
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              닫기
            </button>
            {!loginCheckFailed && (
              <Link
                to={loginUrl}
                className="rounded-xl bg-[#8661b5] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#73509f] focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                로그인 / 회원가입하러 가기
              </Link>
            )}
          </div>
        </div>
      </Modal>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-52 motion-safe:animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
            />
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className="rounded-3xl border border-red-100 bg-red-50 px-6 py-10 text-center text-sm text-red-500">
          리뷰 목록을 불러오지 못했습니다.
        </div>
      )}

      {!isLoading && !isError && reviewList.length === 0 && (
        <div className="rounded-2xl bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
          <FiEdit3
            aria-hidden="true"
            className="mx-auto mb-3 text-xl text-violet-500"
          />
          아직 리뷰가 없어요. 첫 감상을 남겨보세요.
        </div>
      )}

      {!isLoading && !isError && reviewList.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {reviewList.map((review) => (
              <ReviewCard
                key={review.reviewId}
                review={review}
                hideSpoilers={hideSpoilers}
                trackName={
                  review.trackId
                    ? reviewTracks?.get(review.trackId)?.trackName
                    : undefined
                }
                onClick={setSelectedReviewId}
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                shape="full"
                size="lg"
                className="px-8"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? "불러오는 중..." : "리뷰 더 보기"}
              </Button>
            </div>
          )}
        </>
      )}

      <ReviewCreateModal
        open={isModalOpen && isAuthenticated}
        onClose={() => setIsModalOpen(false)}
        contentId={contentId}
        contentTitle={contentTitle}
      />

      <ReviewDetailModal
        open={selectedReviewId != null}
        reviewId={selectedReviewId}
        onClose={() => setSelectedReviewId(null)}
      />
    </div>
  );
};
