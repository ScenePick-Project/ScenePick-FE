import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { dailyPicks } from "../dailyPicks";
import type { HomeContent } from "../types/homeTypes";
import { useContentBasic } from "@features/contentDetail/hooks/useContentDetail";

const genres: Record<string, string> = {
  ACTION: "액션",
  ADVENTURE: "모험",
  ANIMATION: "애니메이션",
  ROMANCE: "로맨스",
  DRAMA: "드라마",
  MYSTERY: "미스터리",
  THRILLER: "스릴러",
  HORROR: "공포",
  COMEDY: "코미디",
  CRIME: "범죄",
  DOCUMENTARY: "다큐멘터리",
  FAMILY: "가족",
  FANTASY: "판타지",
  HISTORY: "역사",
  MUSIC: "음악",
  SCIENCE_FICTION: "SF",
  TV_MOVIE: "TV 영화",
  WAR: "전쟁",
  WESTERN: "서부",
};

export default function DailyPicks({ contents }: { contents: HomeContent[] }) {
  const [now] = useState(Date.now);
  const picks = dailyPicks(contents, now);
  const [slide, setSlide] = useState(0);
  const index = slide % picks.length;
  const { content, feature } = picks[index];
  const [failed, setFailed] = useState<string[]>([]);
  const { data } = useContentBasic(content.contentId);
  const wide = feature && !failed.includes(feature.backdrop);
  const move = (delta: number) =>
    setSlide((index + delta + picks.length) % picks.length);
  const arrow =
    "grid size-10 place-items-center rounded-full border border-white/40 bg-black/25 transition hover:bg-white/25 focus-visible:outline-white";

  return (
    <section
      aria-label="오늘의 추천작"
      className="relative isolate flex min-h-[430px] items-end overflow-hidden rounded-3xl bg-slate-950 text-white sm:min-h-[390px] sm:items-center lg:min-h-[440px]"
    >
      {wide ? (
        <img
          key={feature.backdrop}
          alt=""
          fetchPriority="high"
          src={`https://image.tmdb.org/t/p/w1280/${feature.backdrop}.jpg`}
          onError={() => setFailed((prev) => [...prev, feature.backdrop])}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[45%_center] sm:left-auto sm:w-[85%] sm:object-center"
        />
      ) : (
        content.posterImageUrl &&
        !failed.includes(content.posterImageUrl) && (
          <img
            src={content.posterImageUrl}
            alt=""
            onError={() =>
              setFailed((prev) => [...prev, content.posterImageUrl])
            }
            className="absolute right-0 top-0 -z-20 h-full w-full object-cover object-top sm:w-1/2 sm:object-contain"
          />
        )
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent sm:bg-gradient-to-r sm:from-slate-950 sm:from-15% sm:via-slate-950/70 sm:via-40% sm:to-transparent sm:to-80%" />
      <div
        className="w-full px-6 pb-20 pt-40 sm:w-3/5 sm:px-12 sm:py-14 lg:w-[52%] lg:px-16"
        aria-live="polite"
        aria-atomic="true"
      >
        <p className="mb-4 flex items-center gap-2 text-sm font-bold">
          <span className="h-4 w-1 rounded-full bg-indigo-400" />
          오늘의 추천작
        </p>
        <h1 className="break-keep text-3xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">
          {content.title}
        </h1>
        <p className="mt-3 text-sm text-slate-200">
          {[
            content.contentType === "MOVIE" ? "영화" : "드라마",
            ...(data?.genreList ?? [])
              .slice(0, 3)
              .map((genre) => genres[genre] ?? genre),
          ].join("  ·  ")}
        </p>
        <p className="mt-4 line-clamp-3 break-keep text-sm leading-6 text-white/90 sm:text-base sm:leading-7">
          {feature?.intro ?? data?.synopsis}
        </p>
        <Link
          to={`/content/${content.contentId}`}
          className="mt-6 inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-indigo-100"
        >
          상세 보기 <FiArrowRight />
        </Link>
      </div>
      {picks.length > 1 && (
        <div className="absolute bottom-5 right-6 flex items-center gap-2 sm:bottom-8 sm:right-10">
          <span className="mr-2 rounded-full bg-black/50 px-3 py-1 text-sm font-bold tabular-nums">
            {index + 1} / {picks.length}
          </span>
          <button
            type="button"
            aria-label="이전 추천작"
            className={arrow}
            onClick={() => move(-1)}
          >
            <FiChevronLeft size={21} />
          </button>
          <button
            type="button"
            aria-label="다음 추천작"
            className={arrow}
            onClick={() => move(1)}
          >
            <FiChevronRight size={21} />
          </button>
        </div>
      )}
    </section>
  );
}
