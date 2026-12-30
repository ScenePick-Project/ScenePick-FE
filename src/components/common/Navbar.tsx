import { Link, NavLink, useLocation } from "react-router-dom";
import { FiGrid, FiUser } from "react-icons/fi";
import { DiscoverLinks } from "@features/home/components/DiscoverLinks";
import { Logo } from "@components/common/Logo.tsx";
import { useEffect, useState } from "react";
import type { UserAuthResponseDto } from "@features/user/types/userType.ts";
import { checkLogin } from "@features/user/api/userApi.ts";
import defaultProfileImage from "@/assets/images/default-profile.png";
import { useQuery } from "@tanstack/react-query";
import { getProfile } from "@features/mypage/mypageApi.ts";
import { NotificationBell } from "@features/user/components/NotificationBell.tsx";

const categories = [
  { to: "/", label: "홈" },
  { to: "/movie", label: "영화" },
  { to: "/drama", label: "드라마" },
  { to: "/ost", label: "OST" },
];

export default function Navbar() {
  const location = useLocation();
  const [userAuth, setUserAuth] = useState<UserAuthResponseDto | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const profile = useQuery({
    queryKey: ["mypage", userAuth?.userId, "profile"],
    queryFn: getProfile,
    enabled: !!userAuth?.userId,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 8 * 60 * 1000,
  });

  useEffect(() => {
    // 토큰 존재 여부를 서버에 물어봄
    const fetchAuth = async () => {
      setLoading(true);
      try {
        const data = await checkLogin();
        setUserAuth(data);
      } catch {
        setUserAuth(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAuth();
  }, []);

  const isAuthed = !!userAuth;
  const isAdmin = userAuth?.role === "ROLE_ADMIN";

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between px-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-4 md:h-[76px]">
        <Link
          to="/"
          aria-label="ScenePick 홈"
          className="relative justify-self-start rounded-lg max-sm:[&>div>div:last-child]:hidden"
        >
          <Logo />
          <span
            aria-hidden="true"
            className="absolute left-[11px] top-1/2 -translate-y-1/2 border-y-[7px] border-l-[11px] border-y-transparent border-l-blue-500"
          />
        </Link>

        <nav
          aria-label="작품 탐색"
          className="flex rounded-full bg-slate-100 p-1 text-[13px] sm:text-sm"
        >
          {categories.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className="grid h-9 min-w-10 place-items-center rounded-full px-1 font-extrabold text-slate-600 transition-colors hover:text-primary aria-[current=page]:bg-slate-950 aria-[current=page]:text-white min-[360px]:min-w-12 sm:min-w-[68px] md:h-10 md:min-w-[88px] md:text-[15px]"
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-self-end sm:gap-2 max-sm:[&>button]:size-8 max-sm:[&>a]:size-8">
          <button
            type="button"
            popoverTarget="discover"
            aria-label="둘러보기"
            title="둘러보기"
            className="grid size-9 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
          >
            <FiGrid size={19} aria-hidden="true" />
          </button>
          <div
            key={location.key}
            id="discover"
            popover="auto"
            className="fixed bottom-auto left-auto right-[max(1rem,calc((100vw-78rem)/2))] top-[70px] m-0 w-72 max-w-[92vw] rounded-2xl border border-slate-100 bg-white p-2 shadow-[0_14px_44px_rgba(15,23,42,.16)]"
          >
            <DiscoverLinks compact />
            {isAdmin && (
              <Link
                to="/admin"
                className="block rounded-xl p-3 text-sm font-bold hover:bg-slate-100"
              >
                관리자
              </Link>
            )}
          </div>
          {loading ? null : isAuthed ? (
            <>
              {userAuth.userId && <NotificationBell userId={userAuth.userId} />}
              <Link
                to="/mypage"
                aria-label="마이페이지"
                className="flex items-center"
              >
                <img
                  src={
                    profile.data?.imageUrl &&
                    failedImage !== profile.data.imageUrl
                      ? profile.data.imageUrl
                      : defaultProfileImage
                  }
                  onError={() => setFailedImage(profile.data?.imageUrl ?? null)}
                  alt=""
                  className="size-8 sm:size-9 rounded-full border border-gray-200 object-cover"
                />
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              aria-label="로그인"
              className="grid size-9 place-items-center rounded-full text-sm font-extrabold text-slate-800 hover:bg-slate-100 sm:h-10 sm:w-auto sm:border sm:border-slate-200 sm:px-5"
            >
              <FiUser size={20} className="sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">로그인</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
