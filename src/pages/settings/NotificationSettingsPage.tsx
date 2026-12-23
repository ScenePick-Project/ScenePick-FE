import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@components/ui/Button.tsx";
import { useCurrentUser } from "@features/user/hooks/useUser.ts";
import { getErrorStatus } from "@features/moment/api/momentApi.ts";
import {
  getNotificationSettings,
  saveNotificationSettings,
  type NotificationSettings,
} from "@features/user/api/notificationSettingsApi.ts";

const options: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
}[] = [
  {
    key: "reviewLikeEnabled",
    title: "리뷰 좋아요",
    description: "다른 회원이 내 리뷰에 좋아요를 누르면 알려드려요.",
  },
  {
    key: "reviewBookmarkEnabled",
    title: "리뷰 북마크",
    description: "다른 회원이 내 리뷰를 북마크하면 알려드려요.",
  },
];

export default function NotificationSettingsPage() {
  const user = useCurrentUser();
  const client = useQueryClient();
  const queryKey = ["notification-settings", user.data?.userId];
  const saving = useRef(false);
  const [message, setMessage] = useState("");
  const settings = useQuery({
    queryKey,
    queryFn: getNotificationSettings,
    enabled: !!user.data?.userId,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const save = useMutation({
    mutationFn: saveNotificationSettings,
    onSuccess: async (data) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, data);
    },
  });
  const toggle = async (key: keyof NotificationSettings) => {
    if (
      !settings.data ||
      saving.current ||
      settings.isFetching ||
      settings.isError ||
      save.isError
    )
      return;
    saving.current = true;
    setMessage("");
    try {
      await save.mutateAsync({ ...settings.data, [key]: !settings.data[key] });
      setMessage("알림 설정이 저장되었습니다.");
    } catch {
      // 응답이 유실됐을 수 있으므로 재조회 전에는 추가 저장을 막는다.
    } finally {
      saving.current = false;
    }
  };
  const retry = () => {
    save.reset();
    setMessage("");
    void settings.refetch();
  };
  if (
    [user.error, settings.error, save.error].some(
      (error) => getErrorStatus(error) === 401,
    ) ||
    (user.isSuccess && !user.data?.userId)
  ) {
    return (
      <Navigate replace to="/login?redirect=%2Fsettings%2Fnotifications" />
    );
  }

  return (
    <section className="mx-auto min-h-[65vh] w-full max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/mypage" className="text-sm text-gray-600 hover:text-primary">
        ← 마이페이지
      </Link>
      <h1 className="mb-3 mt-4 text-2xl font-bold text-gray-900">알림 설정</h1>
      <p className="mb-8 text-sm leading-6 text-gray-600">
        ScenePick 안에서 받고 싶은 알림을 선택해주세요. 변경한 설정은 자동으로
        저장됩니다.
      </p>
      {user.isError ? (
        <div role="alert" className="space-y-3">
          <p>로그인 상태를 확인하지 못했습니다.</p>
          <Button onClick={() => void user.refetch()}>다시 확인</Button>
        </div>
      ) : user.isPending || settings.isPending ? (
        <p role="status" className="text-sm text-gray-600">
          알림 설정을 불러오는 중...
        </p>
      ) : settings.isError ? (
        <div role="alert" className="space-y-3">
          <p>알림 설정을 불러오지 못했습니다.</p>
          <Button onClick={retry}>다시 확인</Button>
        </div>
      ) : settings.data ? (
        <>
          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white px-5 sm:px-6">
            {options.map(({ key, title, description }) => {
              const enabled = settings.data[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-5 py-6"
                >
                  <div>
                    <h2
                      id={`${key}-label`}
                      className="font-semibold text-gray-900"
                    >
                      {title}
                    </h2>
                    <p
                      id={`${key}-help`}
                      className="mt-1 text-sm leading-6 text-gray-500"
                    >
                      {description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-labelledby={`${key}-label`}
                    aria-describedby={`${key}-help`}
                    disabled={
                      save.isPending || save.isError || settings.isFetching
                    }
                    onClick={() => void toggle(key)}
                    className="flex shrink-0 flex-col items-center gap-1.5 rounded-md p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${enabled ? "bg-primary" : "bg-gray-300"}`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`}
                      />
                    </span>
                    <span aria-hidden="true" className="text-xs text-gray-500">
                      {enabled ? "켜짐" : "꺼짐"}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-5 text-sm leading-6 text-gray-500">
            알림을 꺼도 이미 받은 알림은 유지됩니다. 다시 켜면 이후 활동부터
            알림을 받을 수 있어요.
          </p>
          {save.isPending && (
            <p role="status" className="mt-4 text-sm text-gray-600">
              알림 설정을 저장하고 있습니다.
            </p>
          )}
          {message && !save.isPending && (
            <p role="status" className="mt-4 text-sm text-green-700">
              {message}
            </p>
          )}
          {save.isError && (
            <div role="alert" className="mt-4 space-y-3 text-sm text-red-600">
              <p>저장 결과를 확인하지 못했습니다. 설정을 다시 확인해주세요.</p>
              <Button variant="outline" onClick={retry}>
                설정 다시 확인
              </Button>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
