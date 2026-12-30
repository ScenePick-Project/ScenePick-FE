import { Link, NavLink } from "react-router-dom";
import { Button } from "../ui/Button.tsx";
import { Logo } from "@components/common/Logo.tsx";
import { useEffect, useState } from "react";
import type { UserAuthResponseDto } from "@features/user/types/userType.ts";
import { checkLogin } from "@features/user/api/userApi.ts";
import defaultProfileImage from "@/assets/images/default-profile.png";
import { useQuery } from "@tanstack/react-query";
import { getProfile } from "@features/mypage/mypageApi.ts";
import { NotificationBell } from "@features/user/components/NotificationBell.tsx";

export default function Navbar() {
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
    <header className="fixed top-0 left-0 w-full h-16 bg-white border-b border-gray-200 z-50 flex items-center px-4">
      <div className="flex items-center justify-between w-full max-w-screen-xl mx-auto">
        <div className="flex items-center gap-3 sm:gap-8">
          {" "}
          {/* 로고와 메뉴 사이 간격 조절 */}
          <Link
            to="/"
            className="flex shrink-0 items-center [&>div]:gap-1 sm:[&>div]:gap-3 [&>div>div:first-child]:hidden sm:[&>div>div:first-child]:flex [&>div>div:last-child]:text-lg sm:[&>div>div:last-child]:text-2xl"
          >
            <Logo />
          </Link>
          <nav className="flex gap-1 sm:gap-6 items-center whitespace-nowrap text-xs sm:text-base">
            <NavLink
              to="/movie"
              className="border-b-2 border-transparent px-1 py-3 font-semibold text-gray-600 transition-colors hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary"
            >
              영화
            </NavLink>
            <NavLink
              to="/drama"
              className="border-b-2 border-transparent px-1 py-3 font-semibold text-gray-600 transition-colors hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary"
            >
              드라마
            </NavLink>
            {/* ADMIN일 때만 관리자 메뉴 노출 */}
            {isAdmin && (
              <Link
                to="/admin"
                className="text-gray-600 hover:text-blue-600 font-semibold transition-colors"
              >
                관리자
              </Link>
            )}
          </nav>
        </div>

        <nav className="flex gap-1 sm:gap-4 items-center">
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
                  className="w-9 h-9 rounded-full border border-gray-200 object-cover"
                />
              </Link>
            </>
          ) : (
            <Button variant={"ghost"} asChild>
              <Link to={"/login"}>
                <span className="sm:hidden">로그인</span>
                <span className="hidden sm:inline">로그인 / 회원가입</span>
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
