import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Button } from "@components/ui/Button.tsx";
import Input from "@components/ui/Input.tsx";
import { withdrawAccount } from "@features/user/api/userApi.ts";
import type { BaseResponse } from "@shared/baseResponse.ts";

export function AccountWithdrawal() {
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (confirmation !== "회원 탈퇴" || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await withdrawAccount({
        confirmation,
        currentPassword: password || undefined,
      });
      window.location.replace("/login?withdrawn=1");
    } catch (cause) {
      if (isAxiosError<BaseResponse<unknown>>(cause)) {
        if (cause.response?.data?.code === "USER4006") {
          setError(
            "현재 비밀번호를 확인해주세요. 비밀번호로 가입한 계정은 비밀번호 입력이 필요합니다.",
          );
          return;
        }
        if (cause.response?.status === 401) {
          window.location.replace("/login?redirect=%2Fsettings%2Faccount");
          return;
        }
      }
      setError(
        "탈퇴 처리 결과를 확인하지 못했습니다. 다시 시도하거나 로그인 상태를 확인해주세요.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  return (
    <section
      aria-labelledby="withdrawal-heading"
      className="mt-10 border-t border-gray-200 pt-6"
    >
      <h2
        id="withdrawal-heading"
        className="mb-2 text-lg font-semibold text-red-700"
      >
        회원 탈퇴
      </h2>
      <p id="withdrawal-help" className="mb-5 text-sm text-gray-600">
        탈퇴하면 계정과 프로필을 복구할 수 없으며 모든 기기에서 로그인이
        차단됩니다. 작성한 리뷰·채팅은 남습니다. 계정 식별 정보는 보관되며 같은
        계정으로 재가입할 수 없습니다. 소셜 서비스 자체의 계정은 삭제되지
        않습니다.
      </p>
      <form
        onSubmit={submit}
        aria-label="회원 탈퇴"
        aria-describedby="withdrawal-help"
        className="space-y-4"
      >
        <fieldset disabled={pending} className="space-y-4">
          <div>
            <label
              htmlFor="withdrawal-password"
              className="mb-2 block text-sm font-medium"
            >
              현재 비밀번호 (비밀번호로 가입한 계정)
            </label>
            <Input
              id="withdrawal-password"
              type="password"
              autoComplete="current-password"
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="withdrawal-confirmation"
              className="mb-2 block text-sm font-medium"
            >
              확인을 위해 ‘회원 탈퇴’를 입력해주세요.
            </label>
            <Input
              id="withdrawal-confirmation"
              autoComplete="off"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="destructive"
            className="w-full"
            disabled={pending || confirmation !== "회원 탈퇴"}
          >
            {pending ? "탈퇴 처리 중..." : "회원 탈퇴"}
          </Button>
        </fieldset>
        {pending && (
          <p role="status" className="text-sm text-gray-600">
            탈퇴를 처리하고 있습니다.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
