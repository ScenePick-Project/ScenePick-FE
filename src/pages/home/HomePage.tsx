import { useSearchParams } from "react-router-dom";
import { Tabs } from "@components/ui/Tabs.tsx";
import RecommendationSection from "@features/home/components/RecommendationSection.tsx";
import ReviewFeed from "@features/home/components/ReviewFeed.tsx";
import TrendingMenu from "@features/home/components/TrendingMenu.tsx";
import ScenePlaylist from "@features/home/components/ScenePlaylist.tsx";

const tabs = [
  { id: "recommendations", label: "추천", component: RecommendationSection },
  { id: "trending", label: "트렌딩", component: TrendingMenu },
  { id: "reviews", label: "리뷰 피드", component: ReviewFeed },
  { id: "playlist", label: "플레이리스트", component: ScenePlaylist },
];

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const { id: activeId, component: Section } =
    tabs.find((tab) => tab.id === params.get("tab")) ?? tabs[0];

  return (
    <>
      <Tabs
        items={tabs}
        fillMobile
        activeId={activeId}
        onChange={(id) => {
          const next = new URLSearchParams(params);
          if (id !== activeId) {
            next.delete("view");
            next.delete("chatType");
          }
          if (id !== "recommendations") next.set("tab", id);
          else next.delete("tab");
          setParams(next);
        }}
      />
      <Section />
    </>
  );
}
