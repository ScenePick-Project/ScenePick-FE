import { useContentEpisodes } from "../hooks/useContentDetail";
import { genres } from "../utils/presentation";
import type {
  ContentBasicDto,
  SeasonDto,
} from "@features/contentDetail/types/contentDetailTypes.ts";

interface InfoTabProps {
  content?: ContentBasicDto;
  season?: SeasonDto | null;
  isSeasonLoading?: boolean;
  hasSeasons?: boolean;
}

export const InfoTab = ({
  content,
  season,
  isSeasonLoading,
  hasSeasons,
}: InfoTabProps) => {
  const { data: episodes } = useContentEpisodes(
    content?.contentId ?? 0,
    season?.seasonNo,
  );
  if (!content || isSeasonLoading)
    return <div className="py-10 text-gray-400">정보를 불러오는 중...</div>;

  const isTv = hasSeasons ?? (content.seasonList?.length ?? 0) > 0;
  if (isTv && !season) {
    return <div className="py-10 text-gray-400">시즌을 선택하세요.</div>;
  }
  const synopsis = season?.overview?.trim() || content.synopsis?.trim();
  const date = episodes?.find((episode) => episode.episodeNo === 1)?.airDate;
  const facts = [
    ["시즌 첫 방영일", date?.slice(0, 10).replaceAll("-", ". ")],
    ["에피소드", episodes?.length ? `${episodes.length}화` : null],
    [
      "장르",
      content.genreList.map((genre) => genres[genre] ?? genre).join(", "),
    ],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-6">
      {facts.length > 0 && (
        <dl className="flex flex-wrap gap-x-10 gap-y-4 border-b border-slate-100 pb-6 sm:gap-x-16">
          {facts.map(([label, value]) => (
            <div key={label} className="space-y-1">
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="font-bold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div>
        <h3 className="mb-2 font-bold text-slate-900">줄거리</h3>
        <p className="whitespace-pre-line break-keep text-[15px] leading-8 text-slate-700 [overflow-wrap:anywhere] sm:text-base sm:leading-8">
          {synopsis || "등록된 줄거리가 없습니다."}
        </p>
      </div>
    </div>
  );
};
