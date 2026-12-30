import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@components/ui/Button.tsx";
import PosterCard from "@features/home/components/PosterCard.tsx";
import {
  getContentPage,
  type BrowseContent,
} from "@features/contentDetail/api/contentApi.ts";

export default function BrowsePage({
  type,
}: {
  type: BrowseContent["contentType"];
}) {
  const label = type === "MOVIE" ? "영화" : "드라마";
  const list = useInfiniteQuery({
    queryKey: ["content", "browse", type],
    initialPageParam: null as number | null,
    queryFn: ({ pageParam }) => getContentPage(type, pageParam),
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    staleTime: 5 * 60_000,
    retry: false,
  });
  const titles = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="py-7 sm:py-10" aria-labelledby="browse-title">
      <header className="mb-6 flex items-center justify-between gap-3">
        <h1 id="browse-title" className="text-2xl font-extrabold sm:text-3xl">
          {label} 전체보기
        </h1>
        <span className="text-sm text-slate-500">최근 등록순</span>
      </header>
      {list.isPending && <p role="status">작품을 불러오는 중이에요.</p>}
      {list.isError && !list.isFetchNextPageError && (
        <div role="alert">
          <p>작품을 불러오지 못했어요.</p>
          <Button
            className="mt-3"
            disabled={list.isFetching}
            onClick={() => void list.refetch()}
          >
            다시 시도
          </Button>
        </div>
      )}
      {list.isSuccess && titles.length === 0 && (
        <p role="status">아직 등록된 {label} 작품이 없어요.</p>
      )}
      <ul
        aria-label={label + " 목록"}
        className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        {titles.map((content) => (
          <li key={content.contentId} className="min-w-0">
            <PosterCard content={content} />
          </li>
        ))}
      </ul>
      {list.isFetchNextPageError && (
        <p role="alert" className="mt-6 text-center">
          다음 작품을 불러오지 못했어요.
        </p>
      )}
      {list.hasNextPage && (
        <Button
          variant="outline"
          shape="full"
          className="mx-auto mt-8 flex min-w-40"
          disabled={list.isFetching}
          onClick={() => void list.fetchNextPage()}
        >
          {list.isFetchingNextPage
            ? "불러오는 중…"
            : list.isFetchNextPageError
              ? "다시 시도"
              : "더 보기"}
        </Button>
      )}
    </section>
  );
}
