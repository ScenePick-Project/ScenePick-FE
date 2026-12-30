import DailyPicks from "./DailyPicks";
import { DiscoverLinks } from "./DiscoverLinks";
import { Button } from "@components/ui/Button.tsx";
import { useHomeRecommendations } from "@features/home/hooks/useHomeRecommendations.ts";
import PosterCard from "@features/home/components/PosterCard.tsx";
import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

export default function RecommendationSection() {
  const recommendations = useHomeRecommendations();
  const list = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const count = recommendations.data?.contentList.length ?? 0;
  const arrows = count > 0 && !(edges.start && edges.end);
  const updateEdges = () => {
    const element = list.current;
    if (element)
      setEdges({
        start: element.scrollLeft <= 1,
        end:
          element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
      });
  };
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    return () => observer.disconnect();
  }, [count, recommendations.isError, recommendations.isPending]);
  let content;

  if (recommendations.isError) {
    content = (
      <div role="alert">
        <p>추천 작품을 불러오지 못했어요</p>
        <Button
          type="button"
          className="mt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          disabled={recommendations.isFetching}
          onClick={() => void recommendations.refetch()}
        >
          {recommendations.isFetching ? "다시 확인하는 중…" : "다시 시도"}
        </Button>
      </div>
    );
  } else if (recommendations.isPending) {
    content = <p role="status">추천 작품을 불러오는 중이에요</p>;
  } else if (recommendations.data.contentList.length === 0) {
    content = <p role="status">아직 표시할 작품이 없어요</p>;
  } else {
    content = (
      <ul
        ref={list}
        onScroll={updateEdges}
        aria-label="추천 작품 목록"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {recommendations.data.contentList.map((item) => (
          <li
            key={item.contentId}
            className="w-[42%] shrink-0 snap-start sm:w-[calc((100%-3rem)/4)] lg:w-[calc((100%-4rem)/5)] xl:w-[calc((100%-5rem)/6)]"
          >
            <PosterCard content={item} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="min-w-0 py-4 md:py-5">
      {recommendations.isSuccess && count > 0 && (
        <DailyPicks contents={recommendations.data.contentList} />
      )}
      <DiscoverLinks />
      <section className="mt-7 md:mt-9" aria-labelledby="recommendations-title">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="recommendations-title"
            className="text-xl font-extrabold sm:text-2xl"
          >
            추천 작품
          </h2>
          {arrows && (
            <div className="flex gap-2">
              {([-1, 1] as const).map((direction) => {
                const prev = direction === -1;
                const Icon = prev ? FiChevronLeft : FiChevronRight;
                return (
                  <Button
                    key={direction}
                    variant="outline"
                    shape="full"
                    size="icon"
                    aria-label={prev ? "이전 작품" : "다음 작품"}
                    disabled={prev ? edges.start : edges.end}
                    className="disabled:opacity-35"
                    onClick={() =>
                      list.current?.scrollBy({
                        left: direction * list.current.clientWidth,
                        behavior: "smooth",
                      })
                    }
                  >
                    <Icon aria-hidden="true" />
                  </Button>
                );
              })}
            </div>
          )}
        </div>
        {content}
      </section>
    </div>
  );
}
