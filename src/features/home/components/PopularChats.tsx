import { useQueries } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import type { HomeContent } from "../types/homeTypes";
import {
  FiMessageCircle,
  FiArrowUpRight,
  FiChevronRight,
  FiFilm,
  FiRefreshCw,
} from "react-icons/fi";
import { getChatMessages } from "@features/chat/chatApi";
import { useHomeRecommendations } from "../hooks/useHomeRecommendations";

const minute = 60000;
const barsPerHour = 3;
const barDuration = (60 * minute) / barsPerHour;

async function getActivity(contentId: number) {
  const { items, hasNext } = await getChatMessages(contentId);
  const now = Date.now();
  const times = items
    .map(({ createdAt }) =>
      Date.parse(
        /Z$|[+-]\d\d:\d\d$/.test(createdAt) ? createdAt : createdAt + "+09:00",
      ),
    )
    .filter((time) => time > now - 1440 * minute && time <= now + minute);
  if (!times.length) return null;
  const activity = Array<number>(24 * barsPerHour).fill(0);
  for (const time of times) {
    const barsAgo = Math.max(0, Math.floor((now - time) / barDuration));
    activity[activity.length - 1 - barsAgo]++;
  }
  return {
    activity,
    count: times.length,
    latest: Math.max(...times),
    capped: hasNext && times.length === items.length,
  };
}

type Room = NonNullable<Awaited<ReturnType<typeof getActivity>>> & {
  content: HomeContent;
};

const filters = { ALL: "전체", MOVIE: "영화", TV: "드라마" } as const;

function ActivityWave({ activity }: { activity: number[] }) {
  const peak = Math.max(1, ...activity);
  const lastHour = activity.slice(-barsPerHour).reduce((sum, n) => sum + n, 0);
  return (
    <span
      role="img"
      aria-label={`최근 24시간 대화량, 최근 한 시간 메시지 ${lastHour}개`}
      title="20분 단위 메시지 수 · 오른쪽이 최신"
      className="flex h-7 w-full items-center gap-px lg:gap-[2px]"
    >
      {activity.map((count, i) => (
        <span
          key={i}
          className={`flex-1 rounded-full ${count ? "bg-gradient-to-t from-orange-500 to-amber-300" : "bg-white/45"}`}
          style={{ height: count ? 5 + 23 * Math.sqrt(count / peak) : 3 }}
        />
      ))}
    </span>
  );
}

function RoomLink({
  room,
  rank,
  now,
  featured,
}: {
  room: Room;
  rank: number;
  now: number;
  featured: boolean;
}) {
  const { content, count, capped, latest } = room;
  const [failed, setFailed] = useState(false);
  const age = Math.max(0, Math.floor((now - latest) / minute));
  const time =
    age === 0
      ? "방금"
      : age < 60
        ? age + "분 전"
        : Math.floor(age / 60) + "시간 전";
  const live = age < 5;
  const poster = content.posterImageUrl && !failed;
  const number = (
    <span
      className={
        featured
          ? "font-sans text-5xl font-black italic leading-none tracking-tighter drop-shadow-[0_2px_5px_#0006] sm:text-[52px]"
          : "w-6 shrink-0 text-center font-sans text-lg font-extrabold italic text-slate-500"
      }
    >
      {rank}
      <span className="sr-only">위</span>
    </span>
  );
  const badge = live && (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-sans text-[10px] font-extrabold tracking-wider ${featured ? "bg-emerald-300 text-emerald-950" : "bg-emerald-50 text-emerald-800"}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-emerald-600 motion-safe:animate-pulse"
      />
      LIVE
    </span>
  );
  const media = poster ? (
    <img
      src={content.posterImageUrl}
      alt=""
      onError={() => setFailed(true)}
      className={
        featured
          ? "absolute inset-0 size-full object-cover object-[center_24%] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
          : "size-full object-cover"
      }
    />
  ) : (
    <FiFilm
      aria-hidden="true"
      size={featured ? 52 : 20}
      className="opacity-50"
    />
  );
  const messages = (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-sans text-sm font-bold tabular-nums ${featured ? "" : "rounded-full bg-indigo-50 px-2.5 py-1.5 text-primary"}`}
    >
      <FiMessageCircle aria-hidden="true" size={16} />
      <span className="sr-only">메시지 </span>
      {count}
      {capped ? "+" : ""}
    </span>
  );
  const href = `/content/${content.contentId}#content-chat`;
  if (featured)
    return (
      <Link
        to={href}
        className="group relative isolate flex h-full min-h-52 flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-slate-950 p-5 text-white shadow-lg shadow-slate-900/10 focus-visible:ring-4 focus-visible:ring-indigo-400 md:min-h-72 lg:min-h-80 lg:p-6"
      >
        <div className="absolute inset-0 -z-20 grid place-items-center">
          {media}
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(155deg,rgba(5,8,23,0.78),transparent_40%),linear-gradient(0deg,rgba(5,8,23,0.98),rgba(5,8,23,0.78)_32%,transparent_78%)]" />
        <div className="flex items-start justify-between">
          {number}
          <div className="flex items-center gap-1.5">
            {rank === 1 && count >= 10 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 font-sans text-[11px] font-extrabold tracking-wider text-white ring-1 ring-white/20 backdrop-blur-md">
                <span aria-hidden="true" className="text-sm leading-4">
                  🔥
                </span>{" "}
                HOT
              </span>
            )}
            {badge}
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="mb-1 text-xs font-bold text-white/85">
                {filters[content.contentType]}
              </div>
              <h2
                className="line-clamp-2 break-keep text-2xl font-extrabold leading-tight tracking-tight drop-shadow"
                title={content.title}
              >
                {content.title}
              </h2>
              <div className="mt-3 flex items-center gap-3">
                {messages}
                <span aria-hidden="true" className="h-3 w-px bg-white/40" />
                <span className="text-xs text-white/90">{time}</span>
              </div>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md transition-colors group-hover:bg-orange-500 group-hover:border-orange-400">
              <FiArrowUpRight aria-hidden="true" size={21} />
              <span className="sr-only">씬톡 입장</span>
            </span>
          </div>
          <div className="mt-3">
            <ActivityWave activity={room.activity} />
          </div>
        </div>
      </Link>
    );
  return (
    <Link
      to={href}
      className="group flex items-center gap-3 rounded-2xl px-1 py-3 transition-colors hover:bg-indigo-50/70 focus-visible:ring-2 focus-visible:ring-primary sm:gap-4 sm:px-3"
    >
      {number}
      <span className="grid h-[68px] w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100">
        {media}
      </span>
      <div className="min-w-0 flex-1">
        <h2
          className="truncate font-extrabold text-slate-900 group-hover:text-primary"
          title={content.title}
        >
          {content.title}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          {badge}
          <span>
            {filters[content.contentType]} · {time}
          </span>
        </div>
      </div>
      {messages}
      <FiChevronRight
        className="hidden shrink-0 text-slate-400 group-hover:text-primary sm:block"
        aria-hidden="true"
      />
    </Link>
  );
}

export default function PopularChats() {
  const [params, setParams] = useSearchParams();
  const type = params.get("chatType");
  const filter = type === "MOVIE" || type === "TV" ? type : "ALL";
  function setFilter(key: keyof typeof filters) {
    const next = new URLSearchParams(params);
    if (key === "ALL") next.delete("chatType");
    else next.set("chatType", key);
    setParams(next, { replace: true });
  }
  const home = useHomeRecommendations();
  const titles = home.data?.contentList.slice(0, 10) ?? [];
  const queries = useQueries({
    queries: titles.map(({ contentId }) => ({
      queryKey: ["home", "chat-activity", contentId, barDuration],
      queryFn: () => getActivity(contentId),
      retry: false,
      refetchInterval: minute,
    })),
  });
  const matches = (content: HomeContent) =>
    filter === "ALL" || content.contentType === filter;
  const failed = queries.filter((q, i) => q.isError && matches(titles[i]));
  const error = home.isError || failed.length > 0;
  const loading =
    home.isPending || queries.some((q, i) => q.isPending && matches(titles[i]));
  const visible = queries
    .flatMap(({ data, isError }, index) =>
      data && !isError && matches(titles[index])
        ? [{ ...data, content: titles[index] }]
        : [],
    )
    .sort((a, b) => b.count - a.count || b.latest - a.latest);
  const now = Date.now();
  const featuredCount = Math.min(3, visible.length);
  return (
    <section className="space-y-6 py-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-slate-950">
            <span aria-hidden="true" className="text-[28px]">
              🔥
            </span>
            인기 씬톡
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            최근 24시간 동안 추천작에 올라온 메시지가 많은 순서예요.
          </p>
        </div>
        <div
          role="group"
          aria-label="작품 유형"
          className="flex rounded-full bg-slate-100 p-1 text-sm font-bold"
        >
          {(["ALL", "MOVIE", "TV"] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className="rounded-full px-5 py-2 text-slate-600 transition-colors hover:text-primary aria-pressed:bg-primary aria-pressed:text-white"
            >
              {filters[key]}
            </button>
          ))}
        </div>
      </header>
      {error && (
        <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm">
          {visible.length
            ? "일부 씬톡을 제외했어요."
            : "씬톡을 불러오지 못했어요."}
          <button
            className="ml-3 font-bold underline"
            disabled={home.isFetching || failed.some((q) => q.isFetching)}
            onClick={() => {
              if (home.isError) void home.refetch();
              failed.forEach((q) => void q.refetch());
            }}
          >
            다시 시도
          </button>
        </div>
      )}
      {loading ? (
        <div role="status" className="grid gap-4 md:grid-cols-3">
          <span className="sr-only">대화를 확인하고 있어요…</span>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="min-h-52 rounded-3xl bg-slate-100 motion-safe:animate-pulse md:min-h-72 lg:min-h-80"
            />
          ))}
        </div>
      ) : visible.length ? (
        <>
          <ol className="grid gap-4 md:grid-cols-6">
            {visible.slice(0, featuredCount).map((room, i) => (
              <li
                key={room.content.contentId}
                className={
                  featuredCount === 1
                    ? "md:col-span-6"
                    : featuredCount === 2
                      ? "md:col-span-3"
                      : "md:col-span-2"
                }
              >
                <RoomLink room={room} now={now} rank={i + 1} featured />
              </li>
            ))}
          </ol>
          {visible.length > 3 && (
            <ol start={4} className="grid gap-x-8 gap-y-1 md:grid-cols-2">
              {visible.slice(3).map((room, i) => (
                <li
                  className="min-w-0 border-b border-slate-100"
                  key={room.content.contentId}
                >
                  <RoomLink
                    room={room}
                    now={now}
                    rank={i + 4}
                    featured={false}
                  />
                </li>
              ))}
            </ol>
          )}
          <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <FiRefreshCw aria-hidden="true" />
            작품별 최신 50개 기준 · 1분마다 갱신
          </p>
        </>
      ) : (
        !error && (
          <div
            role="status"
            className="rounded-3xl bg-slate-50 px-4 py-14 text-center text-sm text-slate-600"
          >
            <FiMessageCircle
              aria-hidden="true"
              className="mx-auto mb-4 text-slate-400"
              size={36}
            />
            최근 24시간 동안 {filter === "ALL" ? "추천작" : filters[filter]}에
            새 대화가 없어요.
          </div>
        )
      )}
    </section>
  );
}
