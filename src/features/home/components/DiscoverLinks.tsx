import { Link, useLocation } from "react-router-dom";
import { FiChevronRight } from "react-icons/fi";

import trending from "@/assets/icons/trending.svg";
import reviews from "@/assets/icons/reviews.svg";

const destinations = [
  {
    id: "trending",
    title: "트렌딩",
    description: "주간 순위와 인기 씬톡",
    background: "bg-[#eeefff] hover:bg-[#e4e6ff]",
    illustration: trending,
  },
  {
    id: "reviews",
    title: "리뷰 피드",
    description: "다른 사람들의 감상",
    background: "bg-[#fff0e8] hover:bg-[#ffe6d7]",
    illustration: reviews,
  },
];

export function DiscoverLinks({ compact = false }: { compact?: boolean }) {
  const { pathname, search } = useLocation();
  const active = pathname === "/" && new URLSearchParams(search).get("tab");
  return (
    <nav
      aria-label="둘러보기"
      className={compact ? "space-y-1" : "mt-4 grid grid-cols-2 gap-2 sm:gap-4"}
    >
      {destinations.map(
        ({ id, title, description, background, illustration }) => (
          <Link
            key={id}
            to={`/?tab=${id}`}
            aria-current={active === id ? "page" : undefined}
            aria-label={title}
            className={`group flex items-center rounded-2xl text-slate-900 transition-colors ${compact ? "gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 aria-[current=page]:bg-slate-100" : "gap-2 px-2 py-3 sm:gap-4 sm:px-5 sm:py-4 lg:px-7 " + background}`}
          >
            <span
              aria-hidden="true"
              className={`shrink-0 motion-safe:transition-transform group-hover:-rotate-6 group-hover:scale-105 ${compact ? "w-10" : "w-9 sm:w-14 lg:w-[70px]"}`}
            >
              <img src={illustration} width="84" height="72" alt="" />
            </span>
            <span>
              <span
                className={`block font-extrabold tracking-tight ${compact ? "text-sm" : "text-[13px] sm:text-base lg:text-lg"}`}
              >
                {title}
              </span>
              <span
                className={`mt-0.5 text-slate-600 ${compact ? "block text-xs" : "hidden text-xs sm:block lg:text-sm"}`}
              >
                {description}
              </span>
            </span>
            <FiChevronRight
              aria-hidden="true"
              className="ml-auto shrink-0 opacity-50"
            />
          </Link>
        ),
      )}
    </nav>
  );
}
