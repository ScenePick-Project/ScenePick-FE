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
  if (!content || isSeasonLoading)
    return <div className="py-10 text-gray-400">정보를 불러오는 중...</div>;

  const isTv = hasSeasons ?? (content.seasonList?.length ?? 0) > 0;
  if (isTv && !season) {
    return <div className="py-10 text-gray-400">시즌을 선택하세요.</div>;
  }
  const synopsis = season?.overview?.trim() || content.synopsis?.trim();
  return (
    <p className="max-w-[78ch] whitespace-pre-line break-keep text-[15px] leading-8 text-slate-700 [overflow-wrap:anywhere] sm:text-base sm:leading-8">
      {synopsis || "등록된 줄거리가 없습니다."}
    </p>
  );
};
