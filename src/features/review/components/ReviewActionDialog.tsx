import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

interface Props {
  loginMessage?: string;
  onClose: () => void;
  children?: ReactNode;
}

export function ReviewActionDialog({ loginMessage, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  const loginUrl =
    "/login?redirect=" +
    encodeURIComponent(location.pathname + location.search + location.hash);
  return (
    <dialog
      ref={dialog}
      aria-label={loginMessage ? "로그인 안내" : "리뷰 신고"}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/40"
    >
      {loginMessage ? (
        <div className="px-6 pb-6 pt-8 text-center">
          <h3 className="text-xl font-extrabold">로그인이 필요해요</h3>
          <p className="mt-2 text-sm text-slate-600">{loginMessage}</p>
          <div className="mt-6 flex gap-2 text-sm font-bold">
            <button
              type="button"
              onClick={close}
              className="flex-1 rounded-xl bg-slate-100 py-3 text-slate-700 hover:bg-slate-200"
            >
              취소
            </button>
            <Link
              to={loginUrl}
              className="flex-[2] rounded-xl bg-primary py-3 text-white hover:opacity-90"
            >
              로그인 / 회원가입
            </Link>
          </div>
        </div>
      ) : (
        children
      )}
    </dialog>
  );
}
