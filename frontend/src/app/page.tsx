
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Search, UserRound, } from "lucide-react";

import ProfileForm from "@/components/ProfileForm";
import Header from "@/components/Header";

import { useAuth } from "@/components/AuthProvider";

import {
  getCurrentUser,
  getProfile,
} from "@/lib/api";

import type { CareerProfile } from "@/types/career";


export default function Home() {

  const router = useRouter();

  const { user, loading, signOut } = useAuth();

  const [checking, setChecking] = useState(true);

  const [editing, setEditing] = useState(false);
  const [profile, setProfile] =
    useState<CareerProfile | null>(null);

  const [profileOwner, setProfileOwner] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);


  useEffect(() => {

    if (loading) return;

    if (!user) {

      setProfile(null);
      setProfileOwner(null);
      setChecking(false);
      setError("");
      setEditing(false);

      return;
    }

    const controller = new AbortController();

    setChecking(true);
    setError("");
    setProfile(null);
    setProfileOwner(null);

    sessionStorage.removeItem("career_profile");
    sessionStorage.removeItem("selected_job");


    const initialize = async () => {

      try {

        const currentUser = await getCurrentUser(
          controller.signal
        );

        if (controller.signal.aborted) return;

        if (currentUser.user_id !== user.id) {
          throw new Error("사용자 정보가 일치하지 않습니다.");
        }

        if (currentUser.has_profile) {

          const savedProfile = await getProfile(
            controller.signal
          );

          if (controller.signal.aborted) return;

          setProfile(savedProfile);

          if (savedProfile) {

            sessionStorage.setItem(
              "career_profile",
              JSON.stringify(savedProfile)
            );

          }

        }

        setProfileOwner(user.id);

      } catch (error) {

        if (controller.signal.aborted) return;

        console.error(error);

        setError(
          "사용자 정보를 불러오지 못했습니다."
        );

      } finally {

        if (!controller.signal.aborted) {
          setChecking(false);
        }

      }

    };

    initialize();

    return () => controller.abort();

  }, [user?.id, loading, router, retry]);


  const handleLogout = async () => {

    try {

      await signOut();

      sessionStorage.removeItem("career_profile");
      sessionStorage.removeItem("selected_job");
      sessionStorage.removeItem("career_match_result");

      router.replace("/login");

    } catch {

      setError("로그아웃에 실패했습니다.");

    }

  };

  if (loading || checking) {

    return (
      <main className="auth-loading">
        사용자 정보를 확인하고 있습니다...
      </main>
    );

  }


  if (error) {

    return (
      <main className="auth-loading">

        <p>{error}</p>

        <button
          onClick={() => setRetry((value) => value + 1)}
        >
          다시 시도
        </button>

      </main>
    );

  }

  // 비회원
  if (!user) {
    return (
      <main className="career-home">
        <Header />
        <ProfileForm />
      </main>
    );
  }

// 사용자 정보 확인
if (profileOwner !== user.id) {
  return (
    <main className="career-home">
      <Header />
      <div className="auth-loading">
        사용자 정보를 확인하고 있습니다...
      </div>
    </main>
  );
}

  // 신규 사용자
  if (!profile) {
    return (
      <main>
        <Header />
        <ProfileForm />
      </main>
    );

  }

  // // 기존 회원 프로필 수정
  // if (editing && profile) {
  //   return (
  //     <main>
  //       <Header />
  //       <ProfileForm
  //         mode="edit"
  //         defaultProfile={profile}
  //         onSaved={(updatedProfile) => {
  //           setProfile(updatedProfile);
  //           setEditing(false);
  //         }}
  //         onCancel={() => {
  //           setEditing(false);
  //         }}
  //       />
  //     </main>
  //   );
  // }

 // 기존 사용자
return (
  <main className="career-home">

    <Header />

    <section className="career-welcome">
      <h2>다시 만나서 반가워요!</h2>
      <p>당신의 다음 커리어를 찾아보세요.</p>
    </section>

    <section className="career-profile-card">

      <div className="career-profile-header">
        <h3>나의 Career Profile</h3>

        {!editing && (
          <button
            type="button"
            className="profile-edit-button"
            onClick={() => setEditing(true)}
          >
            <Pencil size={14} />
            수정
          </button>
        )}
    
      </div>

      {editing ? (

        <div className="career-profile-inline-edit">

          <ProfileForm
            mode="edit"
            defaultProfile={profile}
            onSaved={(updatedProfile) => {

              setProfile(updatedProfile);

              sessionStorage.setItem(
                "career_profile",
                JSON.stringify(updatedProfile)
              );

              sessionStorage.removeItem(
                "career_match_result"
              );

              sessionStorage.removeItem(
                "selected_job"
              );

              setEditing(false);
            }}
            onCancel={() => {
              setEditing(false);
            }}
          />

        </div>

      ) : (

        <>
          <dl>
            <dt>희망 직무</dt>
            <dd>{profile.target_role}</dd>

            <dt>고용 형태</dt>
            <dd>{profile.employment_type}</dd>

            <dt>경력</dt>
            <dd>{profile.experience}</dd>

            <dt>희망 근무 지역</dt>
            <dd>{profile.region}</dd>

            <dt>희망 연봉</dt>
            <dd>
              {profile.expected_salary || "미입력"}
            </dd>
          </dl>

          <button
            type="button"
            className="career-search-button"
            onClick={() => router.push("/results")}
          >
            <Search size={20} />
            맞춤 채용공고 찾기
          </button>
        </>

      )}

    </section>

  </main>
  );

}
