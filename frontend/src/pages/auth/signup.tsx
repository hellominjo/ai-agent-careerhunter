
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { supabase } from "@/lib/superbase";


export default function SignupPage() {

  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);


  const handleSignup = async (e: FormEvent) => {

    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("비밀번호는 8자 이상 입력해 주세요.");
      return;
    }

    if (password !== confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setLoading(true);

    try {

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        router.replace("/");
        return;
      }

      setSuccess(true);

    } catch (error) {

      setError(getSignupErrorMessage(error));

    } finally {

      setLoading(false);

    }

  };


  if (success) {
    return (
      <main className="login-page">
        <div className="login-card">

          <h1>이메일을 확인해 주세요</h1>

          <p>
            입력하신 이메일로 인증 메일을 발송했습니다.
            이메일 인증을 완료한 후 로그인해 주세요.
          </p>

          <Link href="/login" className="auth-link-button">
            로그인 페이지로 이동
          </Link>

        </div>
      </main>
    );
  }


  return (

    <main className="login-page">

      <div className="login-card">


      <Link href="/">
        <h1 className="login-header">          
          <img
            src="/images/icon.svg"
            alt=""
            width={32}
            height={32}
          />
          <span>Career Hunter</span>
        </h1>
      </Link> 

        <h1>회원가입</h1>

        <p>새로운 커리어를 시작하세요.</p>

        <form onSubmit={handleSignup}>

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
            placeholder="비밀번호 8자 이상"
            autoComplete="new-password"
            minLength={8}
            required
          />

          <label>비밀번호 확인</label>

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="비밀번호를 다시 입력하세요"
            autoComplete="new-password"
            required
          />

          {error && (
            <p className="login-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "가입 처리 중..." : "회원가입"}
          </button>

        </form>

        <div className="auth-footer">
          이미 계정이 있나요?
          <Link href="/login">로그인</Link>
        </div>

      </div>

    </main>

  );

}


function getSignupErrorMessage(error: unknown): string {

  const message =
    error instanceof Error ? error.message : "";

  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error
      ? error.code
      : "";

  switch (code) {

    case "user_already_exists":
    case "email_exists":
      return "이미 가입된 이메일입니다.";

    case "weak_password":
      return "더 안전한 비밀번호를 입력해 주세요.";

    case "email_address_invalid":
      return "올바른 이메일 주소를 입력해 주세요.";

    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "잠시 후 다시 시도해 주세요.";

    case "signup_disabled":
      return "현재 회원가입을 이용할 수 없습니다.";

  }

  if (message === "Failed to fetch") {
    return "네트워크 연결을 확인해 주세요.";
  }

  return "회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.";

}
