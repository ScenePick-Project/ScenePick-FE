# 알림 설정 페이지

설정 모달의 `알림 설정`은 모달을 닫은 뒤 `/settings/notifications`로 이동한다. 기존 RequireAuth 하위에 등록해 직접 접근도 로그인 확인을 거친다.

사이트 내 리뷰 좋아요/북마크 알림을 각각 조절한다. 이름·설명과 `role=switch`, `aria-checked`를 연결했고 키보드 포커스와 켜짐/꺼짐 텍스트를 제공한다. 저장된 서버 값을 표시하며 성공 응답 뒤에만 변경한다. 저장 중에는 두 스위치와 중복 클릭을 막는다.

회원 ID별 query key를 사용하고 저장 성공 시 오래된 조회를 취소한 뒤 응답으로 캐시를 갱신한다. 조회 실패 시 임의의 기본값이나 오래된 스위치를 노출하지 않는다. 저장 응답을 받지 못하면 성공을 주장하지 않고 추가 저장을 막는다. `설정 다시 확인`으로 서버 상태를 조회한 후 다시 변경할 수 있다. 401은 로그인으로 이동한다.

기존 알림 보존과 재활성화 후 이후 활동부터 적용됨을 화면에 안내한다. 기기 푸시·이메일 알림 스위치는 제공하지 않는다.

검증 명령(PowerShell):

```powershell
$testFiles = (Get-ChildItem tests -Filter '*.test.mjs').FullName
node --test $testFiles
npm run build
npx eslint src/features/user/api/notificationSettingsApi.ts src/pages/settings/NotificationSettingsPage.tsx src/features/user/components/SettingsMenuModal.tsx src/router.tsx
```

신규 테스트 8개는 서버 값의 렌더링, 회원별 캐시, 조회 실패/재조회, 성공 응답 후 갱신, 처리 중 중복 차단, 저장 응답 유실/복구, 401, API 요청 본문, 메뉴 이동을 검증한다. 전체 프런트엔드 테스트 60개·빌드·변경 파일 ESLint가 통과했다.

브라우저 자동화 도구가 helper 시작 경로 오류(os error 267)로 실행되지 않아 브라우저 E2E와 시각 확인은 수행하지 못했다. 임시 모의 API/Vite 서버는 종료했으며 실제 회원 데이터(user3 포함)는 변경하지 않았다. 실제 알림 생성 동작은 백엔드 Oracle 통합 테스트에서 확인한다.
