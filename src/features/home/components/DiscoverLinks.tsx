import { Link, useLocation } from "react-router-dom";
import { FiArrowRight, FiMessageSquare, FiTrendingUp } from "react-icons/fi";

const destinations = [
  {
    id: "trending",
    title: "트렌딩",
    description: "작품 순위와 인기 씬톡",
    icon: FiTrendingUp,
    accent: "[&>svg]:text-[#3154de] hover:border-[#526fcb]",
  },
  {
    id: "reviews",
    title: "리뷰 피드",
    description: "영화와 드라마 리뷰 모아보기",
    icon: FiMessageSquare,
    accent: "[&>svg]:text-[#e04a20] hover:border-[#ce704f]",
  },
];

function TicketMark({ trending }: { trending: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="currentColor"
      className="size-7 shrink-0 min-[360px]:size-8 sm:size-10 motion-safe:transition-transform motion-safe:group-hover:-rotate-6"
    >
      {trending ? (
        <path
          d="M5 36 19 21l8 8L43 11M29 11h14v14"
          fill="none"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <path d="M3 15a9 9 0 0 1 9-9h24a9 9 0 0 1 9 9v13a9 9 0 0 1-9 9H23l-11 8v-8a9 9 0 0 1-9-9z" />
          <path
            d="M13 16h9v7l-5 6h-4l4-6h-4zm13 0h9v7l-5 6h-4l4-6h-4z"
            fill="white"
          />
        </>
      )}
    </svg>
  );
}

export function DiscoverLinks({ compact = false }: { compact?: boolean }) {
  const { pathname, search } = useLocation();
  const active = pathname === "/" && new URLSearchParams(search).get("tab");

  return (
    <nav
      aria-label="둘러보기"
      className={
        compact ? "space-y-1" : "mt-4 grid grid-cols-2 gap-2.5 sm:gap-4"
      }
    >
      {destinations.map(({ id, title, description, icon: Icon, accent }) => (
        <Link
          key={id}
          to={`/?tab=${id}`}
          aria-label={title}
          aria-current={active === id ? "page" : undefined}
          className={
            compact
              ? "flex items-center gap-3 rounded-lg p-3 text-sm font-bold hover:bg-slate-50 aria-[current=page]:bg-slate-100"
              : `group flex h-[68px] items-center gap-1.5 overflow-hidden rounded-xl border border-[#aab5c6] bg-white text-[#242935] pl-2.5 transition-colors min-[360px]:gap-2 sm:h-20 sm:gap-2 sm:pl-4 md:gap-4 md:pl-5 lg:h-[88px] lg:pl-7 ${accent}`
          }
        >
          {compact ? (
            <>
              <Icon aria-hidden="true" size={18} />
              {title}
            </>
          ) : (
            <>
              <TicketMark trending={id === "trending"} />
              <span className="flex-1">
                <span className="block whitespace-nowrap text-sm font-extrabold tracking-tight min-[360px]:text-base sm:text-xl">
                  {title}
                </span>
                <span className="mt-0.5 hidden text-[13px] text-slate-600 sm:block">
                  {description}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="grid h-1/2 w-7 shrink-0 place-items-center border-l border-dashed border-slate-200 text-slate-500 min-[360px]:w-9 sm:w-11 md:w-14 lg:w-[76px]"
              >
                <FiArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1 sm:size-5" />
              </span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}
