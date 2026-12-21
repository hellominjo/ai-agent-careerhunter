"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";


import ApplyCoach from "@/components/ApplyCoach";
import Header from "@/components/Header";

import type {
  CareerProfile,
  JobMatch,
} from "@/types/career";


export default function CoachingPage() {

  const router = useRouter();

  const [profile, setProfile] =
    useState<CareerProfile | null>(null);

  const [job, setJob] =
    useState<JobMatch | null>(null);

  const [loading, setLoading] =
    useState(true);


  useEffect(() => {

    try {

      const savedProfile =
        sessionStorage.getItem("career_profile");

      const selectedJob =
        sessionStorage.getItem("selected_job");


      if (!savedProfile) {

        router.replace("/");
        return;

      }


      if (!selectedJob) {

        router.replace("/results");
        return;

      }


      setProfile(JSON.parse(savedProfile));
      setJob(JSON.parse(selectedJob));

      setLoading(false);

    } catch {

      router.replace("/");

    }

  }, [router]);


  if (loading || !profile || !job) {

    return (

      <main className="coaching-page">
 
        {/* 신규 헤더 영역 */} 
        <Header />

        <div className="results-loading">

          <LoaderCircle
            size={28}
            className="loading-spinner"
          />

          <p>자기소개서 코칭을 준비하고 있습니다.</p>

        </div>

      </main>

    );

  }


  return (

    <main className="coaching-page">

      <button
        type="button"
        className="coach-back-button"
        onClick={() => router.push("/results")}
      >

        <ArrowLeft size={18} />

        채용 브리핑으로 돌아가기

      </button>


      <ApplyCoach
        profile={profile}
        job={job}
      />

    </main>

  );
}
