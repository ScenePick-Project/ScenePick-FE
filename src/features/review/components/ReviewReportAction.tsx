import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link, useLocation } from "react-router-dom";
import { verifyChatIdentity } from "@features/chat/chatApi.ts";
import {
  reportReview,
  type ReviewReportReason,
} from "@features/review/api/reviewApi.ts";

interface Props {
  reviewId: number;
  authorId: string;
}

export const ReviewReportAction = ({ reviewId, authorId }: Props) => {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const user = useQuery({
    queryKey: ["user", "me", "chat"],
    queryFn: async () => (await verifyChatIdentity()).user ?? null,
    enabled: expanded,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: "always",
  });
  const loginUrl =
    "/login?redirect=" +
    encodeURIComponent(location.pathname + location.search + location.hash);
  const loginRequired =
    (!user.isPending && !user.isError && !user.data?.userId) ||
    (isAxiosError(user.error) && user.error.response?.status === 401);
  const close = () => {
    setExpanded(false);
    trigger.current?.focus();
  };

  useEffect(() => {
    if (expanded) panel.current?.focus();
  }, [expanded]);

  return (
    <div className="w-full max-w-sm text-left">
      <div className="flex justify-end">
        <button
          ref={trigger}
          type="button"
          aria-expanded={expanded}
          onClick={() => (expanded ? close() : setExpanded(true))}
          className="rounded-full px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary"
        >
          신고하기
        </button>
      </div>
      {expanded && (
        <div
          ref={panel}
          tabIndex={-1}
          role="region"
          aria-label="리뷰 신고"
          className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 focus:outline-none"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
          }}
        >
          <h3 className="mb-3 font-bold text-slate-900">리뷰 신고</h3>
          {user.isPending ? (
            <p role="status">로그인 확인 중...</p>
          ) : loginRequired ? (
            <p className="text-sm text-slate-600">
              신고하려면 로그인해 주세요.{" "}
              <Link className="font-bold text-primary underline" to={loginUrl}>
                로그인 / 회원가입하러 가기
              </Link>
            </p>
          ) : user.isError && !user.data?.userId ? (
            <div role="alert" className="text-sm text-red-600">
              로그인 상태를 확인하지 못했습니다.
              <button
                type="button"
                className="ml-2 underline"
                onClick={() => void user.refetch()}
              >
                다시 확인
              </button>
            </div>
          ) : user.data?.userId === authorId ? (
            <p role="status" className="text-sm text-slate-600">
              본인이 작성한 리뷰는 신고할 수 없습니다.
            </p>
          ) : (
            user.data?.userId && (
              <ReviewReportForm
                key={`${reviewId}:${user.data.userId}`}
                reviewId={reviewId}
                verifyIdentity={async () => {
                  const result = await user.refetch();
                  return (
                    !result.isError && result.data?.userId === user.data?.userId
                  );
                }}
              />
            )
          )}
          <button
            type="button"
            onClick={close}
            className="mt-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary"
          >
            닫기
          </button>
        </div>
      )}
    </div>
  );
};

const ReviewReportForm = ({
  reviewId,
  verifyIdentity,
}: {
  reviewId: number;
  verifyIdentity: () => Promise<boolean>;
}) => {
  const [reason, setReason] = useState<ReviewReportReason | "">("");
  const [error, setError] = useState("");
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [finished, setFinished] = useState(false);
  const submitting = useRef(false);
  const location = useLocation();
  const report = useMutation({
    mutationFn: (selected: ReviewReportReason) =>
      reportReview(reviewId, selected),
    retry: false,
  });
  const [checking, setChecking] = useState(false);
  const pending = checking || report.isPending;

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (!reason || submitting.current || finished) return;
        submitting.current = true;
        setChecking(true);
        setError("");
        setRequiresLogin(false);
        try {
          if (!(await verifyIdentity())) {
            setError("로그인 상태를 확인하지 못했습니다. 다시 시도해 주세요.");
            return;
          }
          await report.mutateAsync(reason);
          setFinished(true);
        } catch (failure) {
          const status = isAxiosError(failure)
            ? failure.response?.status
            : undefined;
          setRequiresLogin(status === 401);
          setError(
            status === 409
              ? "이미 신고한 리뷰입니다."
              : status === 401
                ? "로그인이 필요합니다."
                : status === 403
                  ? "본인 리뷰이거나 신고할 수 없는 상태입니다."
                  : status === 404
                    ? "삭제되었거나 찾을 수 없는 리뷰입니다."
                    : "신고 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.",
          );
        } finally {
          submitting.current = false;
          setChecking(false);
        }
      }}
    >
      {finished ? (
        <p role="status" className="text-sm font-semibold text-primary">
          신고가 접수되었습니다.
        </p>
      ) : (
        <>
          <label className="block text-sm font-semibold text-slate-700">
            신고 사유
            <select
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as ReviewReportReason | "")
              }
              disabled={pending}
              required
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-2 focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="">사유를 선택해 주세요</option>
              <option value="SPOILER">스포일러 포함</option>
              <option value="INAPPROPRIATE">부적절한 내용</option>
              <option value="ADVERTISEMENT">광고/홍보성</option>
            </select>
          </label>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            신고 당시 리뷰 내용과 사유는 검토를 위해 보관됩니다.
          </p>
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {error}
            </p>
          )}
          {requiresLogin && (
            <Link
              to={
                "/login?redirect=" +
                encodeURIComponent(
                  location.pathname + location.search + location.hash,
                )
              }
              className="text-sm text-primary underline"
            >
              로그인하러 가기
            </Link>
          )}
          <button
            type="submit"
            disabled={!reason || pending}
            className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary"
          >
            {pending ? "접수 중..." : "신고 제출"}
          </button>
        </>
      )}
    </form>
  );
};
