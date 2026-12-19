import type { HomeContent } from "./types/homeTypes";
import {
  features,
  featureForPoster,
} from "@features/contentDetail/utils/presentation";

export function dailyPicks(contents: HomeContent[], now: number) {
  const day = Math.floor((now + 9 * 3600000) / 86400000);
  const start = day % features.length;
  const rotation = [...features.slice(start), ...features.slice(0, start)];
  const picks = rotation.flatMap((feature) => {
    const content = contents.find(
      (item) => featureForPoster(item.posterImageUrl) === feature,
    );
    return content ? [{ content, feature }] : [];
  });
  const remaining = contents
    .filter((item) => !picks.some((pick) => pick.content === item))
    .sort((a, b) => a.contentId - b.contentId);
  const offset = day % (remaining.length || 1);
  return [
    ...picks,
    ...[...remaining.slice(offset), ...remaining.slice(0, offset)].map(
      (content) => ({ content, feature: undefined }),
    ),
  ].slice(0, 3);
}
