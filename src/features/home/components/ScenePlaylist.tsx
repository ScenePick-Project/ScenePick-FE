import { useState } from "react";
import { Link } from "react-router-dom";
import { FiSearch, FiMessageSquare } from "react-icons/fi";
import { IoPause, IoPlay } from "react-icons/io5";
import { Artwork, PreviewPlayer } from "./PreviewPlayer";
import { usePreview, type Song } from "../hooks/usePreview";
import { ReviewDetailModal } from "@features/review/components/ReviewDetailModal";
import { useReviewTracks } from "@features/review/hooks/useReview";
import { useReviewFeed } from "../hooks/useReviewFeed";

export default function ScenePlaylist() {
  const feed = useReviewFeed("POPULAR", 10, 10);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const songs = new Map<string, (typeof feed.items)[number]>();
  for (const item of feed.items) {
    const id = item.review.trackId;
    if (id && !songs.has(id)) songs.set(id, item);
  }
  const ids = [...songs.keys()].slice(0, 100);
  const tracks = useReviewTracks(feed.loading ? [] : ids);
  const loading = feed.loading || tracks.isLoading;
  const error = feed.error || tracks.isError;
  const list: Song[] = ids.map((id) => {
    const { content, review } = songs.get(id)!;
    return {
      id,
      content,
      reviewId: review.reviewId,
      track: tracks.data?.get(id),
    };
  });
  const player = usePreview(loading ? [] : list);
  const visible = list.filter(({ content, track }) =>
    [content.title, track?.artistName, track?.trackName].some((v) =>
      v?.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  return (
    <section className="py-6 sm:py-8 md:grid md:grid-cols-[39%_minmax(0,1fr)] md:items-start md:gap-x-6 lg:grid-cols-[36%_minmax(0,1fr)] lg:gap-x-9 xl:gap-x-12">
      <header className="mb-5 space-y-1 sm:mb-6 sm:space-y-2">
        <h1 className="flex items-center gap-3 font-sans text-[28px] font-black leading-tight tracking-[-0.045em] text-slate-950 sm:text-4xl">
          Scene Playlist
          <svg
            viewBox="0 0 42 32"
            className="w-8 text-violet-500 sm:w-10"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3 14v4M9 9v14M15 3v26M21 11v10M27 6v20M33 10v12M39 14v4" />
          </svg>
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          인기 리뷰에 담긴 영화와 드라마 음악을 미리 들어보세요.
        </p>
      </header>
      {error && (
        <div
          role="alert"
          className="col-span-full mb-4 rounded-xl bg-amber-50 p-4 text-sm"
        >
          {tracks.isError
            ? "곡 정보를 불러오지 못했어요."
            : "일부 추천작이나 리뷰를 불러오지 못했어요."}
          <button
            className="ml-3 font-bold underline"
            disabled={feed.retrying || tracks.isFetching}
            onClick={() => {
              feed.retry();
              if (tracks.isError) void tracks.refetch();
            }}
          >
            다시 시도
          </button>
        </div>
      )}
      {loading && (
        <p className="col-span-full" role="status">
          리뷰에서 음악을 찾고 있어요…
        </p>
      )}
      {!loading && !error && !ids.length && (
        <p className="col-span-full" role="status">
          추천작의 인기 리뷰에 첨부된 음악이 아직 없어요.
        </p>
      )}
      {!loading && list.length > 0 && (
        <>
          <PreviewPlayer player={player} />
          <div className="mb-3 mt-6 flex items-center justify-between gap-4 md:col-start-2 md:row-start-1 md:mb-6 md:mt-0 md:self-center">
            <h2 className="flex shrink-0 items-center gap-2 text-base font-extrabold tracking-tight text-slate-950 sm:text-xl">
              수록곡{" "}
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-violet-700">
                {visible.length}
              </span>
            </h2>
            <label className="flex min-w-0 max-w-60 flex-1 items-center gap-2 rounded-full border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm text-slate-500 focus-within:ring-2 focus-within:ring-violet-400 sm:w-64">
              <FiSearch size={16} className="shrink-0" />
              <input
                type="search"
                aria-label="곡, 아티스트, 작품 검색"
                placeholder="곡, 아티스트, 작품 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full min-w-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-500"
              />
            </label>
          </div>
          <div className={player.current ? "min-w-0" : "col-span-full min-w-0"}>
            {!visible.length && (
              <p
                role="status"
                className="py-10 text-center text-sm text-slate-500"
              >
                검색 결과가 없어요.
              </p>
            )}
            <ol className="space-y-0.5">
              {visible.map((song, index) => {
                const { id, track, content, reviewId } = song;
                const active = player.current?.id === id;
                const title = track?.trackName ?? "곡 정보 없음";
                const playing = active && player.playing;
                return (
                  <li
                    key={id}
                    aria-current={active ? "true" : undefined}
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-1 rounded-xl px-2 py-2.5 transition-colors hover:bg-slate-50 aria-[current=true]:bg-violet-50 sm:flex sm:gap-3 sm:px-3"
                  >
                    <span className="hidden w-6 shrink-0 text-center text-xs font-semibold tabular-nums text-slate-500 sm:block">
                      {active ? (
                        <span
                          className="scene-bars text-violet-700"
                          data-playing={playing}
                          aria-hidden="true"
                        >
                          <i />
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                      ) : (
                        String(index + 1).padStart(2, "0")
                      )}
                    </span>
                    <button
                      className="group flex min-w-0 flex-1 items-center gap-3 text-left"
                      disabled={!track?.previewUrl}
                      onClick={() => player.toggle(song)}
                      aria-label={
                        title +
                        (playing
                          ? " 일시정지"
                          : track?.previewUrl
                            ? " 미리듣기"
                            : " 미리듣기 없음")
                      }
                    >
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-inset ring-black/5 sm:size-[50px]">
                        <Artwork key={id} track={track} />
                        {track?.previewUrl && (
                          <span className="absolute inset-0 grid place-items-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                            {playing ? <IoPause /> : <IoPlay />}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span
                          title={title}
                          className={`block truncate text-[15px] font-extrabold tracking-tight ${active ? "text-violet-700" : "text-slate-900"}`}
                        >
                          {title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500 sm:text-[13px]">
                          {track?.artistName}
                        </span>
                      </span>
                    </button>
                    <Link
                      to={`/content/${content.contentId}`}
                      title={content.title}
                      className="col-start-1 row-start-2 ml-[60px] truncate text-xs font-semibold text-slate-500 hover:text-violet-700 hover:underline sm:ml-0 sm:max-w-[24%] sm:text-[13px]"
                    >
                      {content.title}
                    </Link>
                    <button
                      title="리뷰 보기"
                      aria-label={title + " 리뷰 보기"}
                      onClick={() => {
                        player.audio.current?.pause();
                        setReviewId(reviewId);
                      }}
                      className="row-span-2 row-start-1 col-start-2 grid size-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-white hover:text-violet-700"
                    >
                      <FiMessageSquare size={16} />
                    </button>
                    {track?.previewUrl ? (
                      <button
                        aria-label={title + (playing ? " 일시정지" : " 재생")}
                        onClick={() => player.toggle(song)}
                        className={`row-span-2 row-start-1 col-start-3 grid size-9 shrink-0 place-items-center rounded-full transition-colors ${active ? "bg-violet-600 text-white shadow-sm" : "text-slate-600 hover:bg-violet-100 hover:text-violet-700"}`}
                      >
                        {playing ? <IoPause /> : <IoPlay className="ml-0.5" />}
                      </button>
                    ) : (
                      <span className="row-span-2 row-start-1 col-start-3 text-xs text-slate-500">
                        미리듣기 없음
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      )}
      {feed.hasMore && ids.length < 100 && !loading && (
        <button
          className="mt-4 font-bold text-violet-700 md:col-start-2"
          onClick={feed.loadMore}
        >
          더 보기
        </button>
      )}
      <ReviewDetailModal
        open={reviewId !== null}
        reviewId={reviewId}
        onClose={() => setReviewId(null)}
      />
    </section>
  );
}
