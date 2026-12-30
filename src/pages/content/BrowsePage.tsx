import { FiRefreshCw } from "react-icons/fi";
import { Button } from "@components/ui/Button.tsx";
import PosterCard from "@features/home/components/PosterCard.tsx";
import { useHomeRecommendations } from "@features/home/hooks/useHomeRecommendations.ts";
import type { HomeContent } from "@features/home/types/homeTypes.ts";

export default function BrowsePage({
  type,
}: {
  type: HomeContent["contentType"];
}) {
  const label = type === "MOVIE" ? "영화" : "드라마";
  const list = useHomeRecommendations();
  const titles = list.data?.contentList.filter(
    (item) => item.contentType === type,
  );

  return (
    <section className="py-7 sm:py-10" aria-labelledby="browse-title">
      <header className="mb-6 flex items-center justify-between gap-3">
        <h1 id="browse-title" className="text-2xl font-extrabold sm:text-3xl">
          추천 {label}
        </h1>
        <Button
          variant="outline"
          shape="full"
          disabled={list.isFetching}
          onClick={() => void list.refetch()}
        >
          <FiRefreshCw aria-hidden="true" />
          {list.isError ? "다시 시도" : "다른 추천 보기"}
        </Button>
      </header>
      {list.isPending && <p role="status">작품을 불러오는 중이에요.</p>}
      {list.isError && <p role="alert">작품을 불러오지 못했어요.</p>}
      {list.isSuccess && titles?.length === 0 && (
        <p role="status">
          이번 추천에는 {label} 작품이 없어요. 다른 추천을 확인해 보세요.
        </p>
      )}
      <ul
        aria-label={label + " 목록"}
        className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        {titles?.map((content) => (
          <li key={content.contentId} className="min-w-0">
            <PosterCard content={content} />
          </li>
        ))}
      </ul>
    </section>
  );
}
