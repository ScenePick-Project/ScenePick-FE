import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "@/components/ui/Modal";
import { isAxiosError } from "axios";
import { Link, useLocation } from "react-router-dom";
import {
  FiArrowDown,
  FiArrowUp,
  FiMessageCircle,
  FiRefreshCw,
} from "react-icons/fi";
import defaultProfileImage from "@/assets/images/default-profile.png";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { verifyChatIdentity } from "./chatApi";
import { messageLength, validateBody, type ChatConnection } from "./chatModel";
import { useContentChat } from "./useContentChat";

const quickEmoji = [
  ["🔥", "불꽃"],
  ["❤️", "하트"],
  ["😂", "웃음"],
  ["😭", "눈물"],
  ["😮", "놀람"],
  ["👏", "박수"],
] as const;

const connectionLabels: Record<ChatConnection, string> = {
  connecting: "연결 중",
  syncing: "대화 불러오는 중",
  connected: "실시간 연결",
  reconnecting: "다시 연결하는 중",
  offline: "연결 확인 필요",
};

function Avatar({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={url && !failed ? url : defaultProfileImage}
      onError={() => setFailed(true)}
      alt=""
      className="h-8 w-8 shrink-0 rounded-full border border-white bg-[#eae3f3] object-cover"
    />
  );
}

function ChatRoom({
  contentId,
  title,
  userId,
  verifyUser,
  authNotice,
  authPending,
}: {
  contentId: number;
  title?: string;
  userId?: string;
  authNotice?: ReactNode;
  authPending: boolean;
  verifyUser: () => Promise<{ userId: string | undefined; refreshed: boolean }>;
}) {
  const chat = useContentChat(contentId, userId);
  const location = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const authActions = useRef<HTMLDivElement>(null);
  const closeAuthButton = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [checkingUser, setCheckingUser] = useState(false);
  const [unread, setUnread] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const atBottom = useRef(true);
  const previousLast = useRef<string | undefined>(undefined);
  const olderAnchor = useRef<{ id: string; offset: number } | null>(null);
  const composing = useRef(false);
  const mounted = useRef(true);
  const draftOwner = useRef(userId);
  const connected = chat.connection === "connected";
  const length = messageLength(draft);
  const loginUrl =
    "/login?redirect=" +
    encodeURIComponent(location.pathname + location.search);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (userId && draftOwner.current && userId !== draftOwner.current) {
      setDraft("");
      setInputError(null);
    }
    if (userId) draftOwner.current = userId;
  }, [userId]);

  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const lastId = chat.messages.at(-1)?.messageId;
    if (olderAnchor.current && !chat.loadingOlder) {
      const anchor = element.querySelector<HTMLElement>(
        `[data-message-id="${olderAnchor.current.id}"]`,
      );
      if (anchor)
        element.scrollTop +=
          anchor.getBoundingClientRect().top -
          element.getBoundingClientRect().top -
          olderAnchor.current.offset;
      olderAnchor.current = null;
    }
    if (lastId !== previousLast.current) {
      if (atBottom.current && !chat.loadingOlder)
        element.scrollTop = element.scrollHeight;
      else if (previousLast.current) setUnread(true);
    }
    previousLast.current = lastId;
  }, [chat.messages, chat.loadingOlder]);

  useEffect(() => {
    if (!authOpen) return;
    closeAuthButton.current?.focus();
    return () => textarea.current?.focus();
  }, [authOpen]);

  useEffect(() => {
    if (
      authOpen &&
      (!authActions.current?.contains(document.activeElement) ||
        document.activeElement?.matches(":disabled"))
    )
      closeAuthButton.current?.focus();
  }, [authOpen, authNotice]);

  function closeAuth() {
    setAuthOpen(false);
  }

  function addEmoji(emoji: string) {
    const input = textarea.current;
    if (!input || composing.current) return;
    const { selectionStart, selectionEnd } = input;
    const next =
      draft.slice(0, selectionStart) + emoji + draft.slice(selectionEnd);
    if (messageLength(next) > 500) {
      setInputError("메시지는 500자까지 보낼 수 있어요.");
      return;
    }
    input.setRangeText(emoji, selectionStart, selectionEnd, "end");
    setDraft(next);
    setInputError(null);
    input.focus({ preventScroll: true });
  }

  async function send() {
    const error = validateBody(draft);
    if (error) {
      setInputError(error);
      return;
    }
    if (authPending) return;
    if (authNotice || !userId) {
      setInputError(null);
      setAuthOpen(true);
      return;
    }
    if (checkingUser || chat.sending || chat.coolingDown || !connected) return;
    setInputError(null);
    setCheckingUser(true);
    const body = draft;
    try {
      const currentUser = await verifyUser();
      if (
        !mounted.current ||
        currentUser.userId !== userId ||
        !currentUser.userId
      ) {
        if (mounted.current)
          setInputError("로그인 상태가 변경됐어요. 다시 로그인해 주세요.");
        return;
      }
      if (currentUser.refreshed) {
        chat.retry();
        setInputError("로그인을 갱신했어요. 연결이 완료되면 다시 보내주세요.");
        return;
      }
      const sent = await chat.send(body);
      if (sent && mounted.current) {
        setDraft((value) => (value === body ? "" : value));
        atBottom.current = true;
        if (list.current) list.current.scrollTop = list.current.scrollHeight;
      }
    } catch {
      if (mounted.current)
        setInputError(
          "로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.",
        );
    } finally {
      if (mounted.current) {
        setCheckingUser(false);
        textarea.current?.focus();
      }
    }
  }

  function loadOlder() {
    if (chat.loadingOlder || !list.current) return;
    const top = list.current.getBoundingClientRect().top;
    const anchor = [
      ...list.current.querySelectorAll<HTMLElement>("[data-message-id]"),
    ].find((item) => item.getBoundingClientRect().bottom > top);
    if (anchor)
      olderAnchor.current = {
        id: anchor.dataset.messageId!,
        offset: anchor.getBoundingClientRect().top - top,
      };
    void chat.loadOlder();
  }

  return (
    <section
      id="content-chat"
      aria-label="작품 채팅"
      className="flex min-w-0 scroll-mt-24"
    >
      <div className="flex min-h-[clamp(480px,76svh,680px)] min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-[#e4dfec] bg-white shadow-[0_16px_28px_rgba(46,28,73,0.06)] lg:min-h-[clamp(520px,72svh,720px)]">
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-6 sm:px-6">
          <h2
            className="text-base font-bold tracking-tight text-slate-900"
            title={title}
          >
            씬톡
          </h2>
          <span
            role="status"
            className="inline-flex items-center gap-2 text-[11px] text-slate-500"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-500" : "bg-slate-400"}`}
            />
            {connectionLabels[chat.connection]}
          </span>
        </header>

        <div className="relative min-h-[180px] flex-1">
          <div
            ref={list}
            tabIndex={0}
            aria-label="메시지 목록"
            onScroll={() => {
              const element = list.current;
              if (!element) return;
              atBottom.current =
                element.scrollHeight -
                  element.scrollTop -
                  element.clientHeight <
                60;
              if (atBottom.current) setUnread(false);
            }}
            className="absolute inset-0 overflow-y-auto overscroll-contain bg-white px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400 sm:px-5"
          >
            {chat.hasOlder && (
              <div className="mb-6 text-center">
                <button
                  type="button"
                  onClick={loadOlder}
                  disabled={chat.loadingOlder}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-600 focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-50"
                >
                  {chat.loadingOlder ? "불러오는 중…" : "이전 대화 불러오기"}
                </button>
              </div>
            )}
            {chat.olderError && (
              <p
                role="alert"
                className="mb-4 text-center text-xs text-rose-600"
              >
                {chat.olderError}
              </p>
            )}
            {chat.loading && (
              <div role="status" className="space-y-6 py-8">
                <span className="sr-only">대화 내역 불러오는 중</span>
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className={`flex gap-3 motion-safe:animate-pulse ${index === 1 ? "flex-row-reverse" : ""}`}
                  >
                    <div className="h-9 w-9 rounded-full bg-[#eee9f3]" />
                    <div className="h-16 w-3/5 rounded-2xl bg-slate-200/60" />
                  </div>
                ))}
              </div>
            )}
            {!chat.loading &&
              !chat.historyError &&
              chat.messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center pb-8 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-violet-400">
                    <FiMessageCircle size={22} aria-hidden="true" />
                  </div>
                  <p className="font-semibold text-slate-700">
                    첫 이야기를 기다리고 있어요
                  </p>
                  <p className="mt-2 max-w-56 text-sm leading-6 text-slate-400">
                    기억에 남는 장면이나 감상을 가볍게 나눠보세요.
                  </p>
                </div>
              )}
            <ol className="space-y-3">
              {chat.messages.map((message, index) => {
                const own = message.userId === userId;
                const day = message.createdAt.slice(0, 10);
                const showDay =
                  index === 0 ||
                  chat.messages[index - 1].createdAt.slice(0, 10) !== day;
                return (
                  <li key={message.messageId}>
                    {showDay && (
                      <div
                        className="mb-5 flex items-center gap-4"
                        aria-label={day}
                      >
                        <span className="h-px flex-1 bg-[#eee9f3]" />
                        <span className="text-[11px] text-slate-400">
                          {day.replaceAll("-", ". ")}
                        </span>
                        <span className="h-px flex-1 bg-[#eee9f3]" />
                      </div>
                    )}
                    <div
                      data-message-id={message.messageId}
                      className={`flex items-start gap-2.5 ${own ? "flex-row-reverse" : ""}`}
                    >
                      {!own && (
                        <Avatar
                          key={message.profileImageUrl}
                          url={message.profileImageUrl}
                        />
                      )}
                      <div
                        className={`min-w-0 max-w-[82%] sm:max-w-[75%] ${own ? "text-right" : ""}`}
                      >
                        <p className="mb-1.5 truncate text-xs font-medium text-slate-500">
                          {own ? "나" : message.nickname}
                        </p>
                        {quickEmoji.some(
                          ([emoji]) => emoji === message.body.trim(),
                        ) ? (
                          <p className="text-4xl">{message.body}</p>
                        ) : (
                          <p
                            className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-left text-sm leading-5 [overflow-wrap:anywhere] ${own ? "rounded-tr-md bg-[#eae2f8] text-[#60477f]" : "rounded-tl-md bg-[#f5f4f7] text-[#56505e]"}`}
                          >
                            {message.body}
                          </p>
                        )}
                        <time
                          dateTime={message.createdAt}
                          className="mt-1.5 block text-[10px] text-slate-400"
                        >
                          {message.createdAt.slice(11, 16)}
                        </time>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          {unread && (
            <button
              type="button"
              onClick={() => {
                if (list.current)
                  list.current.scrollTop = list.current.scrollHeight;
                atBottom.current = true;
                setUnread(false);
              }}
              className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              새 메시지 <FiArrowDown aria-hidden="true" />
            </button>
          )}
        </div>

        {(chat.historyError ||
          chat.connectionError ||
          chat.connection === "reconnecting" ||
          chat.connection === "offline") && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-800 sm:px-5">
            <span role="status">
              {chat.historyError ||
                chat.connectionError ||
                "연결이 끊겼어요. 대화 내역은 그대로 유지됩니다."}
            </span>
            <button
              type="button"
              onClick={chat.retry}
              className="inline-flex items-center gap-1 font-bold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <FiRefreshCw aria-hidden="true" />
              다시 연결
            </button>
          </div>
        )}

        <footer className="px-4 pb-4 pt-3 sm:px-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <div
              role="group"
              aria-label="빠른 이모지"
              className="mb-2 flex items-center justify-between gap-1"
            >
              {quickEmoji.map(([emoji, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label + " 이모지 추가"}
                  title={label + " 이모지 추가"}
                  disabled={checkingUser || chat.sending}
                  onClick={() => addEmoji(emoji)}
                  className="grid h-9 min-w-0 flex-1 place-items-center rounded-full bg-slate-50 text-lg leading-none ring-1 ring-inset ring-slate-100 transition-colors hover:bg-orange-50 hover:ring-orange-200 focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-50"
                >
                  <span
                    aria-hidden="true"
                    className="motion-safe:transition-transform motion-safe:hover:scale-125"
                  >
                    {emoji}
                  </span>
                </button>
              ))}
            </div>
            <label htmlFor="chat-message" className="sr-only">
              메시지
            </label>
            <div className="flex items-end gap-3 rounded-2xl border border-[#e5deed] bg-white p-1 transition focus-within:border-[#b49bd3] focus-within:ring-2 focus-within:ring-[#f1eafa]">
              <textarea
                id="chat-message"
                ref={textarea}
                rows={1}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setInputError(null);
                }}
                onCompositionStart={() => {
                  composing.current = true;
                }}
                onCompositionEnd={() => {
                  composing.current = false;
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing &&
                    !composing.current &&
                    event.keyCode !== 229
                  ) {
                    event.preventDefault();
                    void send();
                  }
                }}
                aria-describedby="chat-input-help chat-input-error"
                aria-invalid={length > 500 || !!inputError}
                placeholder="이 작품에 대한 생각을 남겨보세요"
                className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                aria-label="메시지 보내기"
                disabled={
                  authPending ||
                  (!!userId &&
                    !authNotice &&
                    (!connected ||
                      checkingUser ||
                      chat.sending ||
                      chat.coolingDown)) ||
                  !!validateBody(draft)
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8661b5] text-white transition hover:bg-[#73509f] focus-visible:ring-4 focus-visible:ring-violet-200 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
              >
                {checkingUser || chat.sending ? (
                  <FiRefreshCw
                    className="motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <FiArrowUp size={20} aria-hidden="true" />
                )}
              </button>
            </div>
            <div
              id="chat-input-help"
              className="mt-2 flex justify-between gap-2 text-[10px] text-slate-400"
            >
              <span>Enter 전송 · Shift + Enter 줄바꿈</span>
              <span className={length > 500 ? "text-rose-500" : ""}>
                {length} / 500
              </span>
            </div>
            <p
              id="chat-input-error"
              role="alert"
              className="mt-2 text-xs text-rose-600 empty:hidden"
            >
              {inputError ||
                chat.sendError ||
                (length > 500 ? "메시지는 500자까지 보낼 수 있어요." : "")}
            </p>
          </form>
          {authPending && (
            <p role="status" className="mt-2 text-xs text-slate-500">
              로그인 상태 확인 중…
            </p>
          )}
        </footer>
      </div>
      <Modal
        open={authOpen}
        onClose={closeAuth}
        className="max-w-sm border border-[#e4dfec]"
        ariaLabel="채팅 로그인 안내"
      >
        <div
          ref={authActions}
          className="p-6"
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const actions = event.currentTarget.querySelectorAll<HTMLElement>(
              "button:not(:disabled), a[href]",
            );
            const first = actions[0];
            const last = actions[actions.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first?.focus();
            }
          }}
        >
          <h3 className="mb-3 text-lg font-bold text-slate-900">
            채팅 참여 안내
          </h3>
          {authNotice || (
            <p className="text-sm text-slate-600">
              {userId
                ? "로그인 상태를 확인했어요. 다시 메시지를 보내주세요."
                : "로그인해 주세요."}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              ref={closeAuthButton}
              onClick={closeAuth}
              className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              닫기
            </button>
            {!authNotice && !userId && (
              <Link
                to={loginUrl}
                className="rounded-xl bg-[#8661b5] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#73509f] focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                로그인 / 회원가입하러 가기
              </Link>
            )}
          </div>
        </div>
      </Modal>
    </section>
  );
}

export function ContentChat({
  contentId,
  title,
}: {
  contentId: number;
  title?: string;
}) {
  const queryClient = useQueryClient();
  const user = useQuery({
    queryKey: ["user", "me", "chat"],
    queryFn: async () => (await verifyChatIdentity()).user ?? null,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: "always",
  });
  const userId = user.isError ? undefined : user.data?.userId;
  const loginCheckFailed =
    user.isError &&
    !(isAxiosError(user.error) && user.error.response?.status === 401);
  const authNotice = user.isPending ? (
    <p role="status" className="py-4 text-center text-sm text-slate-500">
      로그인 상태 확인 중…
    </p>
  ) : loginCheckFailed ? (
    <div
      role="status"
      className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800"
    >
      <p>로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      <button
        type="button"
        disabled={user.isFetching}
        onClick={() => void user.refetch()}
        className="mt-3 font-bold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
      >
        {user.isFetching ? "확인 중…" : "로그인 상태 다시 확인"}
      </button>
    </div>
  ) : undefined;
  return (
    <ChatRoom
      key={contentId}
      contentId={contentId}
      title={title}
      userId={userId}
      authNotice={authNotice}
      authPending={user.isPending}
      verifyUser={async () => {
        try {
          const result = await verifyChatIdentity();
          queryClient.setQueryData(["user", "me", "chat"], result.user ?? null);
          if (result.user)
            queryClient.setQueryData(["user", "me"], result.user);
          return { userId: result.user?.userId, refreshed: result.refreshed };
        } catch (error) {
          void user.refetch();
          throw error;
        }
      }}
    />
  );
}
