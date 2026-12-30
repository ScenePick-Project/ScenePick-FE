import { ReviewActionDialog } from "./ReviewActionDialog";
import { getErrorStatus } from "@features/moment/api/momentApi";
import { ReviewReportAction } from "@features/review/components/ReviewReportAction.tsx";
import { useEffect, useRef, useState } from "react";
import { ReviewAuthor } from "./ReviewAuthor";
import { ReviewBookmark } from "./ReviewBookmark";
import { Modal } from "@components/ui/Modal.tsx";
import { useCurrentUser } from "@features/user/hooks/useUser.ts";
import {
  useDeleteReview,
  useReviewDetail,
  useReviewTrack,
  useToggleReviewLike,
} from "@features/review/hooks/useReview.ts";
import {
  formatReviewClipRange,
  getYoutubeEmbedUrl,
  getYoutubeThumbnailUrl,
  getYoutubeWatchUrl,
} from "@features/review/utils/reviewFormat.ts";

interface ReviewDetailModalProps {
  reviewId: number | null;
  open: boolean;
  onClose: () => void;
}

export const ReviewDetailModal = ({
  reviewId,
  open,
  onClose,
}: ReviewDetailModalProps) => {
  const [clipAttempt, setClipAttempt] = useState(0);
  const isPlayingClip = clipAttempt > 0;
  const [isTrackPreviewPlaying, setIsTrackPreviewPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [loginMessage, setLoginMessage] = useState<string>();
  const promptLike = () =>
    setLoginMessage("로그인 후 리뷰에 좋아요를 누를 수 있어요.");
  const user = useCurrentUser(open);
  const currentUser = user.data;
  const {
    data: review,
    isLoading,
    isError,
  } = useReviewDetail(reviewId, open && reviewId != null);
  const { mutateAsync: deleteReviewMutate, isPending: isDeleting } =
    useDeleteReview();
  const { mutateAsync: toggleReviewLikeMutate, isPending: isTogglingLike } =
    useToggleReviewLike();

  useEffect(() => {
    if (!open) {
      setClipAttempt(0);
      setIsTrackPreviewPlaying(false);
      audioRef.current?.pause();
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
      }
    }
  }, [open]);

  useEffect(() => {
    setLoginMessage(undefined);
    setClipAttempt(0);
    setIsTrackPreviewPlaying(false);
    audioRef.current?.pause();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  }, [reviewId]);

  const clipRange = formatReviewClipRange(review?.startTime, review?.endTime);
  const clipLabel = clipRange ?? (review?.youtubeId ? "장면 클립" : null);
  const youtubeEmbedUrl = getYoutubeEmbedUrl(
    review?.youtubeId,
    review?.startTime,
    review?.endTime,
    isPlayingClip,
  );
  const youtubeWatchUrl = getYoutubeWatchUrl(
    review?.youtubeId,
    review?.startTime,
  );
  const youtubeThumbnailUrl = getYoutubeThumbnailUrl(
    review?.youtubeId,
    "hqdefault",
  );
  const isOwnReview =
    !!currentUser?.userId && currentUser.userId === review?.userId;
  const { data: attachedTrack } = useReviewTrack(review?.trackId);

  const handleTrackPreviewToggle = async () => {
    if (!attachedTrack?.previewUrl || !audioRef.current) return;

    if (isTrackPreviewPlaying) {
      audioRef.current.pause();
      return;
    }

    try {
      await audioRef.current.play();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteReview = async () => {
    if (!review) return;

    const shouldDelete = window.confirm("이 리뷰를 삭제할까요?");
    if (!shouldDelete) return;

    try {
      await deleteReviewMutate(review.reviewId);
      alert("리뷰가 삭제되었습니다.");
      onClose();
    } catch (error) {
      console.error(error);
      alert("리뷰 삭제에 실패했습니다.");
    }
  };

  const handleToggleReviewLike = async () => {
    if (!review) return;
    if (
      getErrorStatus(user.error) === 401 ||
      (user.isSuccess && !currentUser?.userId)
    )
      return promptLike();
    if (user.isError) {
      alert("로그인 상태를 확인하지 못했습니다. 다시 시도해 주세요.");
      void user.refetch();
      return;
    }
    if (isOwnReview) {
      alert("본인이 작성한 리뷰에는 좋아요를 누를 수 없습니다.");
      return;
    }

    try {
      await toggleReviewLikeMutate(review.reviewId);
    } catch (error) {
      if (getErrorStatus(error) === 401) return promptLike();
      console.error(error);
      alert("좋아요 처리에 실패했습니다.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel="리뷰 상세"
      className="max-h-[calc(100vh-5.5rem)] max-w-2xl overscroll-contain rounded-3xl bg-white shadow-xl"
    >
      <div className="relative overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-5 z-30 grid size-10 place-items-center rounded-full bg-slate-100 text-2xl text-slate-600 transition hover:bg-slate-200"
          aria-label="닫기"
        >
          ×
        </button>

        {isLoading && (
          <div className="px-8 py-24 text-center text-gray-400">
            리뷰를 불러오는 중...
          </div>
        )}

        {!isLoading && (isError || !review) && (
          <div className="px-8 py-24 text-center text-gray-400">
            리뷰를 불러오지 못했습니다.
          </div>
        )}

        {!isLoading && !isError && review && (
          <div className="relative">
            {review.youtubeId && (
              <div className="relative aspect-video overflow-hidden bg-slate-950">
                {isPlayingClip && youtubeEmbedUrl ? (
                  <iframe
                    key={clipAttempt}
                    src={youtubeEmbedUrl}
                    title={`review-clip-${review.reviewId}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : youtubeThumbnailUrl ? (
                  <>
                    <img
                      src={youtubeThumbnailUrl}
                      alt="리뷰 장면 썸네일"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.18)_0%,rgba(15,23,42,0.08)_24%,rgba(15,23,42,0.52)_100%)]" />
                  </>
                ) : null}

                {!isPlayingClip && (
                  <button
                    type="button"
                    onClick={() => {
                      audioRef.current?.pause();
                      setClipAttempt(1);
                    }}
                    className="absolute left-1/2 top-1/2 z-10 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/12 text-4xl text-white shadow-[0_20px_50px_rgba(15,23,42,0.3)] backdrop-blur-md transition hover:scale-[1.03] hover:bg-white/18"
                    aria-label="모달 안에서 클립 재생"
                  >
                    ▶
                  </button>
                )}

                {!isPlayingClip && clipLabel && (
                  <div className="absolute bottom-6 left-6 z-10 rounded-full border border-white/50 bg-white/92 px-5 py-2.5 text-base font-black text-slate-900 shadow-[0_16px_40px_rgba(15,23,42,0.18)] backdrop-blur">
                    {clipLabel}
                  </div>
                )}
              </div>
            )}

            {isPlayingClip && youtubeWatchUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-100 px-5 py-2 text-xs font-semibold text-neutral-700 sm:px-7">
                <button
                  type="button"
                  className="py-2 hover:underline"
                  onClick={() => setClipAttempt((attempt) => attempt + 1)}
                >
                  구간 다시 재생
                </button>
                <a
                  href={youtubeWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 hover:underline"
                  onClick={() => setClipAttempt(0)}
                >
                  YouTube에서 보기 <span aria-hidden="true">↗</span>
                </a>
              </div>
            )}
            <div className="relative px-5 py-5 sm:px-7 sm:py-6">
              <div className="space-y-6">
                <div className="pr-12">
                  <ReviewAuthor review={review} />
                </div>
                <div>
                  <p className="whitespace-pre-wrap break-words text-base leading-8 text-slate-800">
                    {review.reviewBody}
                  </p>
                </div>

                {review.trackId && (
                  <section className="rounded-2xl bg-slate-50 p-4 sm:p-5">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">
                      연결된 음악
                    </p>
                    {attachedTrack?.previewUrl && (
                      <audio
                        ref={audioRef}
                        src={attachedTrack.previewUrl}
                        preload="none"
                        onPlay={() => setIsTrackPreviewPlaying(true)}
                        onPause={() => setIsTrackPreviewPlaying(false)}
                        onEnded={() => setIsTrackPreviewPlaying(false)}
                      />
                    )}
                    <div className="mt-5 flex items-center gap-5">
                      <button
                        type="button"
                        onClick={handleTrackPreviewToggle}
                        disabled={!attachedTrack?.previewUrl}
                        aria-label={
                          isTrackPreviewPlaying
                            ? "사운드트랙 미리듣기 정지"
                            : "사운드트랙 미리듣기 재생"
                        }
                        className={`relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full transition ${
                          attachedTrack?.previewUrl
                            ? "cursor-pointer hover:scale-[1.03]"
                            : "cursor-default"
                        }`}
                      >
                        <div
                          className={`absolute inset-0 rounded-full bg-[conic-gradient(from_180deg_at_50%_50%,rgba(99,102,241,0.15),rgba(168,85,247,0.45),rgba(59,130,246,0.2),rgba(99,102,241,0.15))] blur-[2px] transition ${
                            isTrackPreviewPlaying ? "opacity-100" : "opacity-60"
                          }`}
                        />
                        <div
                          className={`absolute inset-[10px] overflow-hidden rounded-full border border-white/70 bg-slate-200 shadow-[0_12px_30px_rgba(15,23,42,0.18)] ${
                            isTrackPreviewPlaying ? "animate-spin" : ""
                          }`}
                          style={
                            isTrackPreviewPlaying
                              ? { animationDuration: "8s" }
                              : undefined
                          }
                        >
                          {attachedTrack?.artworkUrl100 ? (
                            <img
                              src={attachedTrack.artworkUrl100}
                              alt={attachedTrack.trackName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,#cbd5f5_0%,#94a3b8_48%,#475569_100%)]" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/15" />
                          <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-slate-900/75" />
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition">
                            {isTrackPreviewPlaying ? (
                              <svg
                                viewBox="0 0 24 24"
                                className="h-5 w-5 fill-current"
                                aria-hidden="true"
                              >
                                <path d="M7 6.75A.75.75 0 0 1 7.75 6h2.5a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75V6.75Zm6 0A.75.75 0 0 1 13.75 6h2.5a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75V6.75Z" />
                              </svg>
                            ) : (
                              <svg
                                viewBox="0 0 24 24"
                                className="ml-0.5 h-5 w-5 fill-current"
                                aria-hidden="true"
                              >
                                <path d="M8.25 6.62c0-1.2 1.34-1.91 2.33-1.22l8.08 5.63a1.5 1.5 0 0 1 0 2.46l-8.08 5.63c-.99.69-2.33-.02-2.33-1.22V6.62Z" />
                              </svg>
                            )}
                          </span>
                        </div>
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                        {attachedTrack?.previewUrl && (
                          <div className="mb-2 flex h-4 items-center gap-1.5">
                            {[0, 1, 2].map((index) => (
                              <span
                                key={index}
                                className={`w-1.5 rounded-full bg-primary/70 transition-all ${
                                  isTrackPreviewPlaying
                                    ? "animate-pulse"
                                    : "h-1.5 opacity-50"
                                }`}
                                style={
                                  isTrackPreviewPlaying
                                    ? {
                                        height: `${12 + index * 4}px`,
                                        animationDelay: `${index * 0.18}s`,
                                      }
                                    : undefined
                                }
                              />
                            ))}
                          </div>
                        )}
                        <p className="line-clamp-2 text-[22px] font-black text-slate-900">
                          {attachedTrack?.trackName ??
                            `Track ${review.trackId}`}
                        </p>
                        <p className="mt-1 text-[15px] text-slate-500">
                          {attachedTrack?.artistName ?? "연결된 음악"}
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                <div className="rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(248,250,252,0.9)_0%,rgba(255,255,255,0.96)_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={handleToggleReviewLike}
                        disabled={isTogglingLike || user.isPending}
                        aria-pressed={review.isLikedByCurrentUser}
                        aria-label={
                          review.isLikedByCurrentUser
                            ? "리뷰 좋아요 취소"
                            : "리뷰 좋아요"
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-rose-500 shadow-sm transition ${
                          review.isLikedByCurrentUser
                            ? "border-rose-300 bg-rose-50"
                            : "border-rose-200 bg-white"
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <span className="text-lg leading-none">♥</span>
                        <span className="text-[24px] font-black leading-none">
                          {review.likeCount}
                        </span>
                      </button>

                      <ReviewBookmark
                        key={`${currentUser?.userId}:${review.reviewId}`}
                        user={user}
                        onLoginRequired={() =>
                          setLoginMessage(
                            "로그인 후 리뷰를 북마크에 저장할 수 있어요.",
                          )
                        }
                        reviewId={review.reviewId}
                      />
                    </div>

                    <div className="flex justify-end">
                      {isOwnReview ? (
                        <button
                          type="button"
                          onClick={handleDeleteReview}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-red-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span>{isDeleting ? "삭제 중..." : "삭제하기"}</span>
                        </button>
                      ) : (
                        open && (
                          <ReviewReportAction
                            key={review.reviewId}
                            reviewId={review.reviewId}
                            authorId={review.userId}
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {loginMessage && (
        <ReviewActionDialog
          loginMessage={loginMessage}
          onClose={() => setLoginMessage(undefined)}
        />
      )}
    </Modal>
  );
};
