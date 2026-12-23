import { useEffect } from "react";
import { InfoTab } from "@features/contentDetail/components/InfoTab.tsx";
import { Tabs } from "@components/ui/Tabs.tsx";
import { CreditTab } from "@features/contentDetail/components/CreditTab.tsx";
import { EpisodeTab } from "@features/contentDetail/components/EpisodeTab.tsx";
import { ReviewTab } from "@features/review/components/ReviewTab.tsx";
import type {
  ContentBasicDto,
  SeasonDto,
} from "@features/contentDetail/types/contentDetailTypes.ts";

const CONTENT_TABS = [
  { id: "info", label: "작품 정보" },
  { id: "credits", label: "출연진" },
  { id: "episode", label: "에피소드" },
  { id: "review", label: "리뷰" },
] as const;

export type TabId = (typeof CONTENT_TABS)[number]["id"];

type ContentTabsProps = {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  contentId: number;
  content?: ContentBasicDto;
  seasons: SeasonDto[];
  selectedSeason: SeasonDto | null;
  selectedSeasonNo: number | null;
  isContentLoading: boolean;
  isTv: boolean;
  isSeasonLoading: boolean;
};

export const ContentTabs = ({
  activeTab,
  setActiveTab,
  contentId,
  content,
  seasons,
  selectedSeason,
  selectedSeasonNo,
  isContentLoading,
  isTv,
  isSeasonLoading,
}: ContentTabsProps) => {
  const visibleTabs = isTv
    ? CONTENT_TABS
    : CONTENT_TABS.filter((tab) => tab.id !== "episode");

  useEffect(() => {
    if (!isTv && activeTab === "episode") {
      setActiveTab("info");
    }
  }, [activeTab, isTv, setActiveTab]);

  return (
    <div>
      <Tabs
        items={visibleTabs}
        fillMobile
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as TabId)}
      />

      <div className="py-6 sm:py-8">
        {activeTab === "info" && (
          <InfoTab
            content={content}
            season={selectedSeason}
            isSeasonLoading={isSeasonLoading}
            hasSeasons={seasons.length > 0}
          />
        )}

        {activeTab === "credits" && (
          <CreditTab
            contentId={contentId}
            seasonNo={isTv ? selectedSeasonNo : undefined}
            isContentLoading={isContentLoading}
            isSeasonLoading={isSeasonLoading}
          />
        )}

        {activeTab === "episode" && (
          <EpisodeTab
            contentId={contentId}
            seasonNo={selectedSeasonNo}
            isContentLoading={isContentLoading}
            isSeasonLoading={isSeasonLoading}
          />
        )}
        {activeTab === "review" && (
          <ReviewTab contentId={contentId} contentTitle={content?.title} />
        )}
      </div>
    </div>
  );
};
