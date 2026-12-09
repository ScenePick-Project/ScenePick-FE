import { request } from "@shared/request.ts";

export type OAuthProvider = "naver" | "kakao" | "google";
export interface OAuthConnection {
  provider: OAuthProvider;
  connected: boolean;
  available: boolean;
}

export const getOAuthConnections = () =>
  request<OAuthConnection[]>({ method: "GET", url: "/user/oauth-connections" });

export const startOAuthConnection = (provider: OAuthProvider) =>
  request<{ authorizationUrl: string }>({
    method: "POST",
    url: `/user/oauth-connections/${provider}`,
    body: {},
  });
