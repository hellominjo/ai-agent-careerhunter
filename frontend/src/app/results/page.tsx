"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";
import { Bookmark, AlertCircle, RefreshCw  } from "lucide-react";

import Link from "next/link";
import Header from "@/components/Header";

import {
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";

import type {
  CareerProfile,
  JobMatch,
  JobMatchResponse,
} from "@/types/career";

import { matchJobs } from "@/lib/api";

import JobBriefing from "@/components/JobBriefing";

type CachedMatchResult = {
  profileKey: string;
  userId: string;
  result: JobMatchResponse;
  savedAt: string;
};

const CACHE_KEY = "career_match_result";

export default function ResultsPage() {

  const router = useRouter();

  // 신규 추가
  const { user, loading: authLoading } = useAuth();

  const [result, setResult] =
    useState<JobMatchResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

 useEffect(() => {

  if (authLoading) return;

  const controller = new AbortController();

  const loadResults = async () => {

    setLoading(true);
    setError("");

    try {

      const savedProfile =
        sessionStorage.getItem("career_profile");

      if (!savedProfile) {
        router.replace("/");
        return;
      }

      const profile: CareerProfile =
        JSON.parse(savedProfile);

      const profileKey = JSON.stringify(profile);
      const userId = user?.id ?? "guest";


      // 1. 기존 채용 브리핑 결과 확인
      const cachedResult =
        sessionStorage.getItem(CACHE_KEY);

      if (cachedResult) {

        try {

          const cached: CachedMatchResult =
            JSON.parse(cachedResult);

          if (
            cached.profileKey === profileKey &&
            cached.userId === userId &&
            cached.result
          ) {

            console.log(
              "[CareerHunter] 기존 브리핑 결과 복원"
            );

            setResult(cached.result);

            return;

          }

        } catch (cacheError) {

          console.warn(
            "[CareerHunter] 캐시 복원 실패",
            cacheError
          );

        }

        sessionStorage.removeItem(CACHE_KEY);

      }


      // 2. 저장된 결과가 없으면 API 호출
      console.log(
        "[CareerHunter] 신규 채용공고 분석 요청"
      );

      const data = await matchJobs(
        profile,
        controller.signal
      );


      if (!controller.signal.aborted) {

        setResult(data);


        // 3. API 응답 결과 저장
        const cache: CachedMatchResult = {
          profileKey,
          userId,
          result: data,
          savedAt: new Date().toISOString(),
        };

        try {

          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify(cache)
          );

          console.log(
            "[CareerHunter] 브리핑 결과 저장 완료"
          );

        } catch (cacheError) {

          console.warn(
            "[CareerHunter] 결과 저장 실패",
            cacheError
          );

        }

      }

    } catch (err) {

      if (controller.signal.aborted) return;

      console.error(err);

      setError(
        "채용공고를 분석하지 못했습니다. 다시 시도해 주세요."
      );

    } finally {

      if (!controller.signal.aborted) {
        setLoading(false);
      }

    }

  };

  loadResults();

  return () => controller.abort();

}, [router, refreshKey, authLoading, user?.id]);


  const handleRefresh = () => {

    sessionStorage.removeItem(CACHE_KEY);

    setResult(null);

    setRefreshKey((prev) => prev + 1);

  };

  const handleCoach = (job: JobMatch) => {

    console.log("Selected Job:", job);

    sessionStorage.setItem(
      "selected_job",
      JSON.stringify(job)
    );

    router.push(`/coaching/${job.id}`);

  };

  return (
    <main className="career-results">

      {/* 신규 헤더 영역 */} 
      <Header />

      <button
        type="button"
        className="results-back"
        onClick={() => router.push("/")}
      >
        <ArrowLeft size={18} />
        검색 조건 변경
      </button>

      {loading ? (

        <div className="results-loading">

          <LoaderCircle
            size={42}
            className="loading-spinner"
          />

          <h2>나에게 맞는 기회를 찾고 있어요.</h2>

          <p>
            채용공고와 입력하신 경력을 분석하고 있습니다.
          </p>

        </div>

      ) : error ? (

      <div className="results-error">

        <div className="results-error-icon">
          <AlertCircle size={28} />
        </div>

        <h3>채용공고를 분석하지 못했어요.</h3>

        <p>잠시 후 다시 시도해 주세요.</p>

        <button
          type="button"
          className="results-retry-button"
          onClick={handleRefresh}
        >
          <RefreshCw size={16} />
          다시 시도하기
        </button>

      </div>

      ) : result ? (
        <>

        <JobBriefing
          result={result}
          onRefresh={handleRefresh}
          onCoach={handleCoach}
        />

        {/* 비회원 회원가입 유도 영역 */}
        {!authLoading && !user && result && (
          <section className="guest-signup-card">

            <div className="guest-signup-icon">
              <Bookmark size={24} />
            </div>

            <h3>나에게 맞는 기회를 놓치지 마세요.</h3>

            <p>
              회원가입하고 나의 커리어 정보를 저장해 보세요.
            </p>

            <Link
              href="/signup"
              className="guest-signup-button"
            >
              무료 회원가입
            </Link>

            <div className="guest-signup-footer">
              <span>이미 계정이 있나요?</span>
              <Link href="/login">로그인</Link>
            </div>

          </section>
         )}
        </>
      ) : null}

    </main>
  );
}