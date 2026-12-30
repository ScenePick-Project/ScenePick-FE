import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { FiBookmark } from "react-icons/fi";

import {
  getReviewBookmarkIds,
  setReviewBookmark,
} from "@features/mypage/mypageApi.ts";
import { getErrorStatus } from "@features/moment/api/momentApi.ts";
import type { useCurrentUser } from "@features/user/hooks/useUser.ts";

interface Props {
  reviewId: number;
  onLoginRequired: () => void;
  user: ReturnType<typeof useCurrentUser>;
}

export function ReviewBookmark({ reviewId, user, onLoginRequired }: Props) {
  const client = useQueryClient();

  const userId = user.data?.userId;
  const queryKey = ["reviewBookmarkIds", userId];
  const ids = useQuery({
    queryKey,
    queryFn: ({ signal }) => getReviewBookmarkIds(signal),
    enabled: !!userId && user.isSuccess,
    staleTime: 60_000,
    retry: false,
  });
  const mutationKey = ["reviewBookmark", userId, reviewId];
  const pending = useIsMutating({ mutationKey }) > 0;
  const change = useMutation({
    mutationKey,
    mutationFn: (save: boolean) => setReviewBookmark(reviewId, save),
    onSuccess: async (_, save) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<number[]>(queryKey, (previous) =>
        save
          ? previous?.concat(reviewId)
          : previous?.filter((id) => id !== reviewId),
      );
      await client.invalidateQueries({
        queryKey: ["mypage", userId, "bookmarks"],
      });
    },
  });

  const error = user.error ?? ids.error ?? change.error;
  const status = getErrorStatus(error);
  const guest = status === 401 || (user.isSuccess && !userId);
  if (status === 403) return <span role="alert">북마크 권한이 없습니다.</span>;
  if (!guest && (user.isError || ids.isError))
    return (
      <button
        type="button"
        className="text-sm text-primary underline"
        onClick={() => void (user.isError ? user.refetch() : ids.refetch())}
      >
        북마크 다시 불러오기
      </button>
    );

  const saved = !guest && !!ids.data?.includes(reviewId);
  const loading = !guest && (ids.isPending || pending);
  const label = loading
    ? "북마크 확인 중"
    : saved
      ? "북마크 해제"
      : "북마크 저장";
  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={saved}
        aria-busy={loading}
        disabled={loading}
        onClick={() =>
          guest
            ? onLoginRequired()
            : change.mutate(!saved, {
                onError: (error) => {
                  if (getErrorStatus(error) === 401) onLoginRequired();
                },
              })
        }
        className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 shadow-sm transition hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:text-primary disabled:opacity-50"
      >
        <FiBookmark
          aria-hidden="true"
          size={20}
          fill={saved ? "currentColor" : "none"}
        />
      </button>
      {!guest && change.isError && (
        <span role="alert" className="text-sm text-red-600">
          북마크 변경에 실패했습니다. 다시 시도해주세요.
        </span>
      )}
    </>
  );
}
