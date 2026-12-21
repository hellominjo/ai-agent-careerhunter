
"use client";

import Link from "next/link";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/superbase";

/* 로그인 오류 처리 */
function getLoginErrorMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "";

  switch (message) {
    case "Invalid login credentials":
      return "이메일 또는 비밀번호가 올바르지 않습니다.";

    case "Email not confirmed":
      return "이메일 인증을 완료해 주세요.";

    case "User not found":
      return "등록된 계정을 찾을 수 없습니다.";

    case "Too many requests":
      return "로그인 시도 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요.";

    case "Failed to fetch":
      return "네트워크 연결을 확인해 주세요.";

    default:
      return "로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.";
  }
}

export default function LoginPage() {

  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent) => {

    e.preventDefault();

    setLoading(true);
    setError("");

    try {

      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        throw error;
      }

      router.replace("/");

    } catch (error) {
       
        setError(getLoginErrorMessage(error));

    } finally {

      setLoading(false);

    }

  };

  return (
    <main className="login-page">

      <div className="login-card">

      <Link href="/">
       <h1 className="login-brand">
          <img
            src="/images/icon.svg"
            alt=""
            width={32}
            height={32}
          />
          <span>Career Hunter</span>
        </h1>
      </Link>

        <p>당신의 다음 커리어를 함께 찾습니다.</p>

        <form onSubmit={handleLogin}>

          <label>이메일</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일을 입력하세요"
            autoComplete="email"
            required
          />

          <label>비밀번호</label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력하세요"
            autoComplete="current-password"
            required
          />

          {error && (
            <p className="login-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "로그인 중..." : "로그인"}
          </button>

        </form>

        <div className="auth-footer">
          계정이 없으신가요?
          <Link href="/signup">회원가입</Link>
        </div>

      </div>

    </main>
  );
}
