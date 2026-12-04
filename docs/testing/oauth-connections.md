# 계정 설정의 소셜 계정 연결

`마이페이지 → 설정 → 계정 설정`에서 네이버·카카오·구글의 연결 상태를 표시한다.
연결 버튼은 본인 인증을 시작하는 API를 호출한 뒤 서버가 준 OAuth URL로 이동한다.
이미 연결된 계정과 서버에 등록되지 않은 제공자는 버튼을 비활성화한다.
연결 시작 중에는 다른 연결 버튼도 비활성화하여 동시에 여러 인증을 시작하지 않는다.

성공·취소·충돌·만료를 돌아온 설정 화면에 안내한다. 외부 계정 ID나 토큰을
프런트엔드 저장소에 보관하거나 요청 본문으로 전달하지 않는다.
이메일이 같은 기존 계정의 소셜 로그인이 거부되면 기존 계정으로 로그인한 뒤 연결하도록 안내한다.
연결 해제나 계정 병합은 제공하지 않는다.

```powershell
node --test tests/oauth-connections.test.mjs
npx eslint src/features/user/api/oauthConnectionsApi.ts src/features/user/components/OAuthConnections.tsx src/pages/settings/AccountSettingsPage.tsx src/features/user/components/userLoginForm.tsx
npm run build
```

화면 테스트는 세 제공자·연결됨·준비 중·대기·조회 실패·진행 중 비활성화·안전한 오류 메시지와
회원 ID 없이 호출되는 연결 API 계약을 확인한다. 서버의 실제 연결 보안·DB 이관은 백엔드 통합 테스트에서 검증한다.
실제 제공자의 인증과 운영 배포 설정은 별도 수동 확인이 필요하다.

2026-12-05: 전체 테스트 44개와 빌드·변경 파일 린트가 통과했다.
Headless Edge와 실제 회원 API·전용 Oracle·로컬 OAuth 제공자로 9개 브라우저 시나리오가 통과했다.
설정 메뉴 진입, 데스크톱/375px 모바일, 세 제공자 연결과 상태 갱신, 같은 회원에 세 연결 유지,
연결한 Google 계정의 기존 회원 로그인 및 refresh, 다른 회원 계정 연결 거부와 조회 재시도를 확인했다.
공통 프로필·알림 등 무관한 GET 조회는 테스트 응답을 제공했다.
