"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export default function Header() {

  const { user, loading, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
      window.location.href = "/";
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="career-header">

      <Link href="/" className="career-brand">
        <img
          src="/images/icon.svg"
          alt=""
          width={32}
          height={32}
        />
        <span>Career Hunter</span>
      </Link>

     {(user || !loading) && (
        <div className="career-header-actions">

          {user ? (
            <>
              <Link
                href="/mypage"
                className="header-login"
              >
                마이페이지
              </Link>

              <span className="header-separator" />

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="header-login"
              >
                로그인
              </Link>

              <Link
                href="/signup"
                className="header-signup"
              >
                회원가입
              </Link>
            </>
          )}

        </div>
      )}

    </header>
  );
}