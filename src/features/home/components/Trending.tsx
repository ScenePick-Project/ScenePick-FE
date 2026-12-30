import { useState } from "react";
import { Link } from "react-router-dom";
import { FiFilm, FiStar } from "react-icons/fi";
import { Button } from "@components/ui/Button.tsx";
import { useTrending } from "../hooks/useTrending";
import type { BrowseContent } from "@features/contentDetail/api/contentApi";

const filters = { ALL: "전체", MOVIE: "영화", TV: "드라마" };

function RankedPoster({
  content,
  rank,
}: {
  content: BrowseContent;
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
  const ranking = useTrending(filter);
  const titles = ranking.data ?? [];
  return (
    <section className="space-y-6 py-8" aria-label="트렌딩">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">
          작품 평점 <span className="text-primary">TOP 10</span>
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
      <details className="text-sm leading-6 text-slate-600">
        <summary className="w-fit cursor-pointer font-bold">
          전체 기간 · 순위 산정 기준
        </summary>
        <p className="mt-2 max-w-2xl break-keep">
          한 사람이 같은 작품에 남긴 별점은 평균을 내 한 표로 계산해요. 평가가
          적은 작품의 순위가 한두 표에 크게 흔들리지 않도록 전체 작품 평균 별점
          5표를 더해 순위 점수를 구해요. 별점 없는 리뷰는 평점에서 제외하고,
          동점이면 리뷰 작성자가 더 많은 작품을 먼저 보여줘요.
        </p>
      </details>
      {ranking.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-amber-50 p-4 text-sm"
        >
          {titles.length
            ? "순위를 갱신하지 못해 이전 결과를 표시합니다."
            : "순위를 불러오지 못했어요."}
          <Button
            variant="outline"
            disabled={ranking.isFetching}
            onClick={() => void ranking.refetch()}
          >
            다시 시도
          </Button>
        </div>
      )}
      {ranking.isPending ? (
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
          {titles.map((content, index) => (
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
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1 font-bold text-slate-900">
                    <FiStar
                      aria-hidden="true"
                      className="fill-amber-400 text-amber-400"
                    />
                    <span className="sr-only">회원 평균 별점 </span>
                    {content.averageRating.toFixed(2)}
                  </span>
                  <span>평가 {content.ratingCount.toLocaleString()}명</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  순위 점수 {content.rankingScore.toFixed(2)} · 리뷰{" "}
                  {content.reviewCount.toLocaleString()}개
                </p>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        !ranking.isError && (
          <p role="status" className="py-12 text-center text-slate-600">
            아직 별점이 등록된 작품이 없어요.
          </p>
        )
      )}
    </section>
  );
}
