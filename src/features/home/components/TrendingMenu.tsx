import { Link, useSearchParams } from "react-router-dom";
import Trending from "./Trending";
import PopularChats from "./PopularChats";

export default function TrendingMenu() {
  const [params] = useSearchParams();
  const chat = params.get("view") === "chat";
  return (
    <>
      <nav
        aria-label="트렌딩 순위"
        className="mt-6 inline-flex rounded-full bg-slate-100 p-1 text-sm font-bold"
      >
        {[
          { label: "작품 순위", isChat: false },
          { label: "인기 씬톡", isChat: true },
        ].map(({ label, isChat }) => (
          <Link
            key={label}
            to={isChat ? "?tab=trending&view=chat" : "?tab=trending"}
            aria-current={chat === isChat ? "page" : undefined}
            className="rounded-full px-5 py-2 text-slate-600 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white"
          >
            {label}
          </Link>
        ))}
      </nav>
      {chat ? <PopularChats /> : <Trending />}
    </>
  );
}
