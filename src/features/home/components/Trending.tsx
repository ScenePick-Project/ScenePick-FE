import { useState } from "react";
import { Link } from "react-router-dom";
import { FiFilm, FiHeart, FiMessageSquare } from "react-icons/fi";
import { Button } from "@components/ui/Button.tsx";
import { useTrending } from "../hooks/useTrending";
import type { HomeContent } from "../types/homeTypes";

const filters = { ALL: "전체", MOVIE: "영화", TV: "드라마" };

function RankedPoster({
  content,
  rank,
}: {
  content: HomeContent;
  rank: number;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative grid aspect-[2/3] place-items-center overflow-hidden rounded-2xl bg-slate-800 text-white shadow-sm">
      {failed || !content.posterImageUrl ? (
        <FiFilm size={36} className="text-slate-400" />
      ) : (
        <img
          src={content.posterImageUrl}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 to-transparent" />
      <span className="absolute bottom-1 left-2 font-sans text-6xl font-black italic leading-none tracking-tighter drop-shadow-md sm:text-7xl lg:text-8xl">
        {rank}
        <span className="sr-only">위</span>
      </span>
      <span className="absolute bottom-3 right-3 text-xs font-bold">
        {filters[content.contentType]}
      </span>
    </div>
  );
}

export default function Trending() {
  const [filter, setFilter] = useState<keyof typeof filters>("ALL");
  const { ranking, loading, error, retrying, retry } = useTrending();
  const titles = ranking.filter(
    ({ content }) => filter === "ALL" || content.contentType === filter,
  );
  return (
    <section className="space-y-6 py-8" aria-label="트렌딩">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">
          주간 트렌딩 <span className="text-primary">TOP 10</span>
        </h1>
        <div className="flex rounded-full bg-slate-100 p-1 text-sm font-bold">
          {(["ALL", "MOVIE", "TV"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className="rounded-full px-5 py-2 text-slate-600 aria-pressed:bg-primary aria-pressed:text-white"
            >
              {filters[key]}
            </button>
          ))}
        </div>
      </header>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-amber-50 p-4 text-sm"
        >
          {ranking.length
            ? "일부 작품을 제외한 순위예요."
            : "순위를 불러오지 못했어요."}
          <Button variant="outline" disabled={retrying} onClick={retry}>
            다시 시도
          </Button>
        </div>
      )}
      {loading ? (
        <div
          role="status"
          className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5"
        >
          <span className="sr-only">순위를 불러오는 중</span>
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="aspect-[2/3] rounded-2xl bg-slate-100 motion-safe:animate-pulse"
            />
          ))}
        </div>
      ) : titles.length ? (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
          {titles.map(({ content, count, likes }, index) => (
            <li key={content.contentId} className="min-w-0">
              <Link
                to={`/content/${content.contentId}`}
                className="group block rounded-2xl focus-visible:outline-primary focus-visible:outline-offset-4"
              >
                <RankedPoster content={content} rank={index + 1} />
                <h2
                  className="mt-3 truncate font-extrabold text-slate-900 group-hover:text-primary sm:text-lg"
                  title={content.title}
                >
                  {content.title}
                </h2>
                <div className="mt-1 flex items-center gap-4 text-sm font-bold text-slate-600">
                  <span className="flex items-center gap-1">
                    <FiHeart className="fill-rose-500 text-rose-500" />
                    <span className="sr-only">좋아요 </span>
                    {likes}
                  </span>
                  <span className="flex items-center gap-1">
                    <FiMessageSquare />
                    <span className="sr-only">리뷰 </span>
                    {count}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        !error && (
          <p role="status" className="py-12 text-center text-slate-600">
            최근 7일간 리뷰가 등록된 작품이 없어요.
          </p>
        )
      )}
    </section>
  );
}
