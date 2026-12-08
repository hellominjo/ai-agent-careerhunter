"use client";

import { useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import type { JobMatch } from "@/types/career";

import ScoreBar from "./ScoreBar";
import MatchDonut from "@/components/MatchDonut";

import { ExternalLink, CalendarDays } from "lucide-react";

interface JobCardProps {
  job: JobMatch;
  onCoach: (job: JobMatch) => void;
}

function formatDeadline(deadline?: string | null) {
  if (!deadline) return null;

  const match = String(deadline).trim().match(
    /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/
  );

  if (!match) return null;

  return `${match[2]}.${match[3]} 마감`;
}


export default function JobCard({
  job,
  onCoach,
}: JobCardProps) {

  const [expanded, setExpanded] = useState(false);
  const deadlineText = formatDeadline(job.deadline);

  return (
    <article className="job-card">

      <div className="job-card-header">

        <div className="job-company-icon">
          <Building2 size={24} />
        </div>

        <div className="job-info">
          <span className="job-company">
            {job.company}
          </span>

          <h3>{job.title}</h3>

          <p>
            {job.region} · {job.min_experience === null? "경력 조건 미확인" : `경력 ${job.min_experience}년 이상`}
          </p>
     
            
            <div className="job-detail-meta">

              {job.source_url && (
                <a
                  href={job.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="job-detail-link"
                >
                  채용공고 상세 보기
                  <ExternalLink size={12} />
                </a>
              )}

              {job.source_url && deadlineText && (
                <span className="job-meta-separator" />
              )}

              {deadlineText && (
                <span className="job-deadline">
                  <CalendarDays size={12} />
                  {deadlineText}
                </span>
              )}

            </div>
        </div>

       <MatchDonut score={job.match_score} />

        {/* <div className="job-match-score">
          <strong>{job.match_score}%</strong>
          <span>적합도</span>
        </div> */}

      </div>
{/* 
      <ScoreBar score={job.match_score} /> */}
      
      <hr />

      <div className="job-reason">
        <strong>추천 이유</strong>
        <span>{job.reason}</span>
      </div>

      <div className="job-actions">

        <button
          type="button"
          className="job-button-outline"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          직무 분석

          {expanded ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}
        </button>

        <button
          type="button"
          className="job-button-primary"
          onClick={() => onCoach(job)}
        >
          자소서 코칭
        </button>

      </div>

      {expanded && (
        <div className="job-detail">

          <h4>주요 업무</h4>
          <p>{job.description}</p>

          <h4>요구 역량</h4>

          <div className="job-skills">
            {job.skills.map((skill) => (
              <span key={skill}>
                {skill}
              </span>
            ))}
          </div>

          <h4>나의 강점</h4>

          {job.strengths.map((item, index) => (
            <div
              key={index}
              className="job-feedback positive"
            >
              <CheckCircle2 size={16} />
              <span>{item}</span>
            </div>
          ))}

          <h4>보완할 부분</h4>

          {job.gaps.length === 0 && (
            <p>현재 기준에서 확인된 보완점이 없습니다.</p>
          )}

          {job.gaps.map((item, index) => (
            <div
              key={index}
              className="job-feedback warning"
            >
              <AlertCircle size={16} />
              <span>{item}</span>
            </div>
          ))}

          {job.unknown_requirements.length > 0 && (
            <>
              <h4>추가 확인 사항</h4>

              {job.unknown_requirements.map(
                (item, index) => (
                  <p key={index}>• {item}</p>
                )
              )}
            </>
          )}

        </div>
      )}

    </article>
  );
}