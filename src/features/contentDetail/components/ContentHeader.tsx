import { useState, type ReactNode } from "react";
import { useContentRatingSummary } from "@features/contentDetail/hooks/useContentDetail.ts";
import type {
  ContentBasicDto,
  SeasonDto,
} from "@features/contentDetail/types/contentDetailTypes.ts";
import { SeasonSelector } from "@features/contentDetail/components/SeasonSelector.tsx";
import { FiArrowDown, FiFilm } from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import { featureForPoster, genres } from "../utils/presentation";
import { getSeasonLabel } from "../utils/seasonUtils";

interface ContentHeaderProps {
  onShowInfo: () => void;
  children?: ReactNode;
  action?: ReactNode;
  content?: ContentBasicDto;
  season?: SeasonDto | null;
  seasons: SeasonDto[];
  selectedSeasonNo: number | null;
  onSeasonChange: (seasonNo: number) => void;
}

export const ContentHeader = ({
  onShowInfo,
  children,
  action,
  content,
  season,
  seasons,
  selectedSeasonNo,
  onSeasonChange,
}: ContentHeaderProps) => {
  const rating = useContentRatingSummary(content?.contentId ?? 0);
  const [failedPoster, setFailedPoster] = useState("");
  const [failedBackdrop, setFailedBackdrop] = useState("");
  if (!content)
    return (
      <div className="h-[420px] motion-safe:animate-pulse rounded-3xl bg-slate-100" />
    );

  const poster = season?.posterImageUrl || content.posterImageUrl;
  const feature = featureForPoster(content.posterImageUrl);
  const backdrop =
    feature && `https://image.tmdb.org/t/p/w1280/${feature.backdrop}.jpg`;
  const wide = backdrop && backdrop !== failedBackdrop;
  const synopsis = season?.overview?.trim() || content.synopsis?.trim();
  const intro =
    (!season && feature?.intro) ||
    synopsis?.split(/(?<=[.!?])\s+/, 2).join(" ");
  const hasPoster = poster && poster !== failedPoster;
  return (
    <section
      aria-label="작품 소개와 채팅"
      className="grid items-start gap-5 lg:items-stretch lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div className="relative isolate grid min-w-0 items-center overflow-hidden rounded-3xl bg-[#121625] p-5 text-white shadow-sm sm:min-h-[420px] sm:p-8 lg:p-6 xl:p-9">
        {wide ? (
          <img
            src={backdrop}
            alt=""
            onError={() => setFailedBackdrop(backdrop)}
            className="absolute inset-0 -z-20 size-full object-cover object-center"
          />
        ) : (
          hasPoster && (
            <img
              src={poster}
              alt=""
              className="absolute inset-0 -z-20 size-full scale-110 object-cover blur-2xl"
            />
          )
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#090c19] via-[#0a0e1d]/80 to-[#10182b]/40 sm:bg-gradient-to-r sm:from-slate-950/40 sm:via-slate-950/85 sm:to-slate-950/70" />
        <div className="grid min-w-0 grid-cols-[34%_minmax(0,1fr)] items-center gap-x-4 gap-y-5 sm:gap-x-7 sm:gap-y-0 xl:gap-x-9">
          <div className="aspect-[2/3] w-full overflow-hidden rounded-xl bg-white/10 shadow-[0_18px_40px_-8px_rgba(0,0,0,0.6)] ring-1 ring-white/20 sm:row-span-2 sm:rounded-2xl">
            {hasPoster ? (
              <img
                src={poster}
                alt={content.title + " 포스터"}
                onError={() => setFailedPoster(poster)}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-slate-300">
                <FiFilm size={24} aria-hidden="true" />
                포스터 준비 중
              </div>
            )}
          </div>
          <div className="min-w-0 sm:self-end">
            {season && (
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-indigo-100 sm:mb-3 sm:text-sm">
                <span className="h-3.5 w-1 rounded-full bg-indigo-400" />
                {getSeasonLabel(season.seasonNo)}
              </p>
            )}
            <h1 className="break-keep text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl xl:text-[40px]">
              {content.title}
            </h1>
            <div
              className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-200 sm:text-sm"
              role="status"
            >
              {rating.isLoading ? (
                "별점 불러오는 중…"
              ) : rating.isError ? (
                "별점을 불러오지 못했어요"
              ) : (
                <>
                  <span className="flex items-center gap-1">
                    <FaStar aria-hidden="true" className="text-amber-400" />
                    <span className="sr-only">별점</span>
                    <strong className="text-base text-white sm:text-lg">
                      {(rating.data?.averageRating ?? 0).toFixed(1)}
                    </strong>{" "}
                    / 5
                  </span>
                  <span>평가 {rating.data?.ratingCount ?? 0}개</span>
                </>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 empty:hidden">
              {content.genreList.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-100 ring-1 ring-inset ring-white/10"
                >
                  {genres[genre] ?? genre}
                </span>
              ))}
            </div>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1 sm:self-start sm:pt-5">
            <p className="line-clamp-4 text-pretty break-keep text-[15px] leading-7 text-slate-100 [overflow-wrap:anywhere] sm:text-base sm:leading-7">
              {intro || "아직 등록된 줄거리가 없어요."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 empty:hidden">
              {synopsis && (
                <button
                  type="button"
                  onClick={onShowInfo}
                  aria-controls="content-details"
                  className="inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-indigo-100 focus-visible:ring-4 focus-visible:ring-indigo-300"
                >
                  줄거리 보기
                  <FiArrowDown aria-hidden="true" />
                </button>
              )}
              {action}
            </div>
          </div>
        </div>
      </div>
      {children}
      {seasons.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-slate-800">시즌 선택</h2>
          <SeasonSelector
            seasons={seasons}
            selectedSeasonNo={selectedSeasonNo}
            onSeasonChange={onSeasonChange}
            contentTitle={content.title}
            variant="header"
          />
        </div>
      )}
    </section>
  );
};
