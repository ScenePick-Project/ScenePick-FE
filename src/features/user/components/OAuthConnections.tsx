import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button } from "@components/ui/Button.tsx";
import {
  getOAuthConnections,
  startOAuthConnection,
  type OAuthProvider,
} from "@features/user/api/oauthConnectionsApi.ts";

const names: Record<OAuthProvider, string> = {
  naver: "네이버",
  kakao: "카카오",
  google: "구글",
};
const errors: Record<string, string> = {
  account_in_use:
    "이미 다른 회원에게 연결된 소셜 계정입니다. 다른 계정으로 시도해주세요.",
  provider_already_connected: "이 서비스의 다른 계정이 이미 연결되어 있습니다.",
  session_changed:
    "로그인한 계정이 변경되었습니다. 다시 로그인한 뒤 연결해주세요.",
  link_expired: "연결 요청이 만료되었습니다. 다시 시도해주세요.",
  account_unavailable: "현재 계정에 소셜 계정을 연결할 수 없습니다.",
};

export function OAuthConnections() {
  const [params] = useSearchParams();
  const reason = params.get("reason") ?? "";
  const failureMessage = Object.hasOwn(errors, reason)
    ? errors[reason]
    : "인증이 취소되었거나 연결하지 못했습니다. 다시 시도해주세요.";
  const connections = useQuery({
    queryKey: ["user", "oauth-connections"],
    queryFn: getOAuthConnections,
    retry: false,
  });
  const connect = useMutation({
    mutationFn: startOAuthConnection,
    onSuccess: ({ authorizationUrl }) =>
      window.location.assign(authorizationUrl),
  });

  return (
    <section
      className="mb-8 border-b border-gray-200 pb-8"
      aria-labelledby="oauth-connections-heading"
    >
      <h2 id="oauth-connections-heading" className="mb-2 text-lg font-semibold">
        소셜 계정 연결
      </h2>
      <p className="mb-4 text-sm text-gray-600">
        연결한 소셜 계정으로도 지금 계정에 로그인할 수 있습니다. 이미 다른
        회원이 사용하는 계정은 연결할 수 없습니다.
      </p>
      {params.get("oauth") === "linked" && (
        <p role="status" className="mb-4 text-sm text-green-700">
          소셜 계정이 연결되었습니다.
        </p>
      )}
      {params.get("oauth") === "failed" && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {failureMessage}
        </p>
      )}
      {connections.isPending && (
        <p role="status" className="text-sm text-gray-600">
          연결 상태를 확인하고 있습니다.
        </p>
      )}
      {connections.isError && (
        <div role="alert" className="text-sm text-red-600">
          <p>연결 상태를 불러오지 못했습니다.</p>
          <Button
            variant="outline"
            onClick={() => void connections.refetch()}
            disabled={connections.isFetching}
          >
            다시 확인
          </Button>
        </div>
      )}
      {connections.data && !connections.isError && (
        <ul className="space-y-3">
          {connections.data.map(({ provider, connected, available }) => (
            <li
              key={provider}
              className="flex items-center justify-between gap-3 rounded-md border border-gray-200 p-3"
            >
              <span className="font-medium">{names[provider]}</span>
              <Button
                variant={connected ? "ghost" : "outline"}
                disabled={connected || !available || connect.isPending}
                aria-label={`${names[provider]} ${connected ? "연결됨" : "연결"}`}
                onClick={() => connect.mutate(provider)}
              >
                {connected
                  ? "연결됨"
                  : !available
                    ? "준비 중"
                    : connect.isPending && connect.variables === provider
                      ? "이동 중..."
                      : "연결"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {connect.isError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          연결을 시작하지 못했습니다. 로그인 상태와 연결을 확인한 뒤 다시
          시도해주세요.
        </p>
      )}
    </section>
  );
}
