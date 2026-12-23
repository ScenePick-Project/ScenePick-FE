import { ContentChat } from "@features/chat/ContentChat.tsx";
import { useEffect, useMemo, useState, useRef } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ContentHeader } from "@features/contentDetail/components/ContentHeader.tsx";
import {
  ContentTabs,
  type TabId,
} from "@features/contentDetail/components/ContentTabs.tsx";
import {
  useContentBasic,
  useContentSeasons,
} from "@features/contentDetail/hooks/useContentDetail.ts";
import { sortSeasons } from "@features/contentDetail/utils/seasonUtils.ts";
import { useCurrentUser } from "@features/user/hooks/useUser.ts";

const ContentDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const contentId = Number(id);
  const { hash } = useLocation();
  const user = useCurrentUser();
  const [activeTab, setActiveTab] = useState<TabId>("info");
  const details = useRef<HTMLElement>(null);
  const { data: content, isLoading: isContentLoading } =
    useContentBasic(contentId);
  const { data: seasonData, isLoading: isSeasonLoading } =
    useContentSeasons(contentId);

  useEffect(() => {
    if (content?.contentId && hash === "#content-chat") {
      document.getElementById("content-chat")?.scrollIntoView();
    }
  }, [content?.contentId, hash]);

  const seasons = useMemo(
    () => sortSeasons(seasonData ?? content?.seasonList),
    [seasonData, content?.seasonList],
  );

  const isTv = seasons.length > 0;
  const isSeasonDataLoading =
    isSeasonLoading && !seasonData && !content?.seasonList;
  const preferredSeasonNo = isTv
    ? (seasons.find((season) => season.seasonNo === 1)?.seasonNo ??
      seasons[0]?.seasonNo ??
      null)
    : null;

  const [selectedSeasonNo, setSelectedSeasonNo] = useState<number | null>(null);

  useEffect(() => {
    if (!isTv) {
      setSelectedSeasonNo(null);
      return;
    }
    if (preferredSeasonNo == null) return;
    setSelectedSeasonNo((prev) => {
      if (prev != null && seasons.some((season) => season.seasonNo === prev)) {
        return prev;
      }
      return preferredSeasonNo;
    });
  }, [isTv, preferredSeasonNo, seasons]);

  const effectiveSeasonNo = selectedSeasonNo ?? preferredSeasonNo;
  const selectedSeason =
    seasons.find((season) => season.seasonNo === effectiveSeasonNo) ?? null;

  return (
    <div className="animate-in fade-in duration-700 min-h-screen bg-[#f6f7fb] pt-6 pb-20">
      <div className="mx-auto max-w-[1320px] px-2 sm:px-5">
        <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
          <Link to="/" className="transition hover:text-violet-600">
            홈
          </Link>
          <span>/</span>
          <span className="truncate text-slate-600">
            {content?.title || "작품 상세"}
          </span>
        </div>
        <ContentHeader
          onShowInfo={() => {
            setActiveTab("info");
            details.current?.focus({ preventScroll: true });
            details.current?.scrollIntoView({ block: "start" });
          }}
          action={
            content &&
            user.isSuccess &&
            !!user.data?.userId && (
              <Link
                to={"/content/" + contentId + "/moments"}
                className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/20 focus-visible:ring-4 focus-visible:ring-violet-300"
              >
                내 모먼트 <span aria-hidden="true">↗</span>
              </Link>
            )
          }
          content={content}
          season={selectedSeason}
          seasons={seasons}
          selectedSeasonNo={effectiveSeasonNo}
          onSeasonChange={(seasonNo) => setSelectedSeasonNo(seasonNo)}
        >
          {content && (
            <ContentChat
              key={contentId}
              contentId={contentId}
              title={content.title}
            />
          )}
        </ContentHeader>

        <section
          ref={details}
          id="content-details"
          tabIndex={-1}
          aria-label="작품 상세 정보"
          className="mt-5 scroll-mt-20 rounded-3xl border border-slate-200/80 bg-white px-4 pt-2 focus-visible:outline-indigo-400 sm:px-8"
        >
          <ContentTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            contentId={contentId}
            content={content}
            seasons={seasons}
            selectedSeason={selectedSeason}
            selectedSeasonNo={effectiveSeasonNo}
            isContentLoading={isContentLoading}
            isTv={isTv}
            isSeasonLoading={isSeasonDataLoading}
          />
        </section>
      </div>
    </div>
  );
};

export default ContentDetailPage;
