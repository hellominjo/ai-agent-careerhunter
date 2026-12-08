"use client";

import {
  Sparkles,
  RefreshCw,
  SearchX,
} from "lucide-react";

import { useState } from "react";

import type {
  JobMatch,
  JobMatchResponse,
} from "@/types/career";

import JobCard from "./JobCard";
import SearchResultCard from "@/components/SearchResultCard";

interface JobBriefingProps {
  result: JobMatchResponse;
  onRefresh: () => void;
  onCoach: (job: JobMatch) => void;
}

type FilterType =
  | "searched"
  | "analyzed"
  | "matched"
  | "recommended";

export default function JobBriefing({
  result,
  onRefresh,
  onCoach,
}: JobBriefingProps) {

  const [activeFilter, setActiveFilter] =
   useState<FilterType>("recommended");

  const displayedJobs =
  activeFilter === "analyzed"
    ? result.analyzed_list ?? []
    : activeFilter === "matched"
      ? result.matched_list ?? []
      : result.jobs;

   const stats = [
      {
        key: "searched",
        label: "전체 검색",
        count: result.searched_jobs ?? 0,
      },
      {
        key: "analyzed",
        label: "AI 맞춤 분석",
        count: result.total_jobs,
      },
      {
        key: "matched",
        label: "맞춤 공고",
        count: result.matched_jobs,
      },
      {
        key: "recommended",
        label: "우선 추천",
        count: result.recommended_jobs,
      },
    ] as const;

  // const statistics = [
  //   {
  //     label: "분석 공고",
  //     value: result.total_jobs,
  //   },
  //   {
  //     label: "맞춤 공고",
  //     value: result.matched_jobs,
  //   },
  //   {
  //     label: "우선 추천",
  //     value: result.recommended_jobs,
  //   },
  // ];

  return (
    <section className="job-briefing">

      <div className="briefing-header">

        <div>
          <h1>나의 채용 브리핑</h1>

          <p>
            {result.is_mock
              ? "Mock Data · 테스트 결과"
              : "AI가 분석한 맞춤 채용공고"}
          </p>
        </div>

        <button
          type="button"
          className="briefing-refresh"
          onClick={onRefresh}
          aria-label="다시 분석하기"
        >
          <RefreshCw size={20} />
        </button>

      </div>

      <div className="job-stats-grid">
        {stats.map((stat) => (
          <button
            key={stat.key}
            type="button"
            aria-pressed={activeFilter === stat.key}
            className={`job-stat-card ${
              activeFilter === stat.key ? "active" : ""
            }`}
            onClick={() => setActiveFilter(stat.key)}
          >
            <span>{stat.label}</span>
            <strong>{stat.count}</strong>
          </button>
        ))}
      </div>

      {/* <div className="briefing-statistics">

        {statistics.map((item, index) => (
          <div
            key={item.label}
            className="stat-card"
          >
            <span>{item.label}</span>

            <strong
              className={
                index > 0 ? "stat-primary" : ""
              }
            >
              {item.value}
            </strong>
          </div>
        ))}

      </div> */}

      <div className="ai-summary">

        <div className="ai-summary-title">
          <Sparkles size={18} />
          <strong>AI 헤드헌터의 의견</strong>
        </div>

        <p>{result.ai_summary}</p>

      </div>

  {activeFilter === "searched" ? (

  <div className="search-result-list">

    {(result.search_results ?? []).length === 0 ? (

      <div className="empty-jobs">
        <SearchX size={40} />
        <h3>검색된 결과가 없습니다.</h3>
        <p>희망 직무나 근무 조건을 변경해 보세요.</p>
      </div>

    ) : (

      (result.search_results ?? []).map((item) => (
        <SearchResultCard
          key={item.url}
          result={item}
        />
      ))

    )}

  </div>

) : (

  <div className="job-list">

    {displayedJobs.length === 0 ? (

          <div className="empty-jobs">
            <SearchX size={40} />
            <h3>
              {activeFilter === "analyzed"
                ? "분석된 채용공고가 없습니다."
                : activeFilter === "matched"
                  ? "맞춤 채용공고가 없습니다."
                  : "추천할 채용공고가 없습니다."}
            </h3>
            <p>희망 직무나 근무 조건을 변경해 보세요.</p>
          </div>

        ) : (

          displayedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onCoach={onCoach}
            />
          ))

        )}

      </div>

    )}

      <p className="matching-disclaimer">
        적합도는 입력 정보를 기반으로 산정된
        참고 지표이며 실제 합격 확률이 아닙니다.
      </p>

    </section>
  );
}