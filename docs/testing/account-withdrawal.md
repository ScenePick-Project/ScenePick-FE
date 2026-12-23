# 회원 탈퇴 설정

계정 설정의 마지막에 탈퇴 안내, 현재 비밀번호 입력, 정확한 `회원 탈퇴` 확인 입력을 추가했다. 확인 입력 전에는 제출할 수 없다. 비밀번호로 가입한 계정은 소셜 연결 여부와 관계없이 현재 비밀번호를 확인하고, 소셜 전용 계정은 비밀번호를 비워 둔다.

처리 중에는 입력과 중복 제출을 막는다. 성공한 경우에만 `/login?withdrawn=1`로 문서 전체를 이동하여 메모리의 기존 회원 상태를 초기화하고 완료 메시지를 표시한다. 비밀번호 오류는 화면에 남겨 재입력을 안내하며, 인증 실패는 로그인으로 돌아간다. 응답을 받지 못하면 성공을 주장하지 않고 결과 확인/재시도를 안내한다.

화면에서 복구 불가, 리뷰·채팅 보관, 계정 식별 정보 보관 및 동일 계정 재가입 불가, 외부 소셜 계정 미삭제를 안내한다. 사용자 ID를 API에 보내지 않는다.

`tests/account-withdrawal.test.mjs`는 요청 경계와 React 이벤트를 사용해 확인 전 차단, 확인 후 제출/성공 이동, 처리 중 중복 방지, 오류 재시도, 401 이동 및 요청 본문을 검증한다. 실제 회원 계정에는 요청하지 않는다. 실제 `user3`를 탈퇴시키거나 개발 DB를 변경하지 않는다.

검증 명령(PowerShell):

```powershell
$testFiles = (Get-ChildItem tests -Filter '*.test.mjs').FullName
node --test $testFiles
npm run build
npx eslint src/features/user/components/AccountWithdrawal.tsx src/features/user/api/userApi.ts src/pages/settings/AccountSettingsPage.tsx src/features/user/components/userLoginForm.tsx
```

백엔드의 일회용 Oracle 통합 테스트와 함께 확인한다. 외부 소셜 제공자 권한 철회나 실제 계정 탈퇴는 수행하지 않는다.
