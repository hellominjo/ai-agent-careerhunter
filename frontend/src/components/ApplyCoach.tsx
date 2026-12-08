
"use client";

import { useState } from "react";

import {
  Sparkles,
  Building2,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  LoaderCircle,
  Copy,
  RotateCcw,
  Check,
} from "lucide-react";

import ScoreBar from "./ScoreBar";

import {
  reviewCoverLetter,
  refineCoverLetter,
} from "@/lib/api";

import type {
  CareerProfile,
  JobMatch,
  CoachingRequest,
  CoachingReview,
  CoachingRefineResponse,
} from "@/types/career";


interface Props {
  profile: CareerProfile;
  job: JobMatch;
}

type Stage = "input" | "review" | "refine";


export default function ApplyCoach({
  profile,
  job,
}: Props) {

  const [stage, setStage] =
    useState<Stage>("input");

  const [question, setQuestion] = useState(
    "지원동기 및 직무와의 연관성을 작성해 주세요."
  );

  const [coverLetter, setCoverLetter] =
    useState("");

  const [maxLength, setMaxLength] =
    useState(1000);

  const [additionalExperience, setAdditionalExperience] =
    useState("");

  const [review, setReview] =
    useState<CoachingReview | null>(null);

  const [revision, setRevision] =
    useState<CoachingRefineResponse | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);


  const characterCount =
    Array.from(coverLetter).length;


  // API 요청 데이터 구성
  const buildRequest = (): CoachingRequest => ({
    job_id: job.id,
    profile,
    question: question.trim(),
    cover_letter: coverLetter.trim(),
    max_length: maxLength,
    additional_experience:
      additionalExperience.trim(),
  });


  // 자기소개서 분석
  const handleReview = async () => {

    if (!question.trim() || !coverLetter.trim()) {
      setError(
        "자기소개서 문항과 내용을 입력해 주세요."
      );
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");
    setReview(null);
    setRevision(null);
    setAdditionalExperience("");

    try {

      const result = await reviewCoverLetter({
        ...buildRequest(),
        additional_experience: "",
      });

      setReview(result);
      setStage("review");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch {

      setError(
        "자기소개서 분석에 실패했습니다. 다시 시도해 주세요."
      );

    } finally {

      setLoading(false);

    }
  };


  // 자기소개서 개선
  const handleRefine = async () => {

    if (loading) return;

    setLoading(true);
    setError("");
    setCopied(false);

    try {

      const result = await refineCoverLetter(
        buildRequest()
      );

      setRevision(result);
      setStage("refine");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch {

      setError(
        "자기소개서 개선에 실패했습니다. 다시 시도해 주세요."
      );

    } finally {

      setLoading(false);

    }
  };


  // 자기소개서 복사
  const handleCopy = async () => {

    if (!revision) return;

    try {

      await navigator.clipboard.writeText(
        revision.revised_text
      );

      setCopied(true);
      setError("");

    } catch {

      setError(
        "복사하지 못했습니다. 텍스트를 직접 선택해 주세요."
      );

    }
  };


  // 기존 내용 수정
  const handleEdit = () => {

    setStage("input");
    setReview(null);
    setRevision(null);
    setAdditionalExperience("");
    setError("");
    setCopied(false);

  };


  // 개선된 자기소개서로 재분석
  const handleReanalysis = () => {

    if (!revision) return;

    setCoverLetter(revision.revised_text);
    handleEdit();

  };


  return (

    <div className="coach-container">

      {/* Header */}
      <header className="coach-header">

        <div className="coach-eyebrow">
          <Sparkles size={16} />
          AI CAREER ASSISTANT
        </div>

        <h1>AI Apply Coach</h1>

        <p>
          당신의 경험을 경쟁력 있는 자기소개서로
        </p>

      </header>


      {/* Selected Job */}
      <section className="coach-job">

        <div className="coach-job-icon">
          <Building2 size={24} />
        </div>

        <div className="coach-job-info">

          <span>{job.company}</span>

          <h3>{job.title}</h3>

          <p>
            {job.region} · {job.employment_type}
            {" · "}
            {job.min_experience === null
            ? "경력 조건 미확인"
            : `경력 ${job.min_experience}년 이상`}
          </p>

            {job.source_url && (
              <a
                href={job.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="job-source-link"
              >
                채용공고 원문 보기 ↗
              </a>
            )}

            {!job.is_mock && (
              <div className="job-source-info">

                <span>
                  {job.deadline
                    ? `마감일 ${job.deadline}`
                    : "마감일 미확인"}
                </span>

                {job.status !== "open" && (
                  <span>채용 진행 여부 원문 확인 필요</span>
                )}

              </div>
            )}
        </div>

        <div className="coach-job-score">

          <strong>{job.match_score}%</strong>

          <span>직무 적합도</span>

        </div>

      </section>


      {/* Progress */}
      <div className="coach-steps">

        <div
          className={`coach-step ${
            stage === "input" ? "active" : "completed"
          }`}
        >
          <span>01</span>
          자기소개서 입력
        </div>

        <div
          className={`coach-step ${
            stage === "review"
              ? "active"
              : stage === "refine"
                ? "completed"
                : ""
          }`}
        >
          <span>02</span>
          AI 분석
        </div>

        <div
          className={`coach-step ${
            stage === "refine" ? "active" : ""
          }`}
        >
          <span>03</span>
          자기소개서 개선
        </div>

      </div>


      {/* STEP 01. 자기소개서 입력 */}
      {stage === "input" && (

        <section className="coach-panel">

          <h2>자기소개서 입력</h2>

          <p className="coach-description">
            지원하는 기업의 자기소개서 문항과
            작성한 내용을 입력해 주세요.
          </p>


          <div className="coach-field">

            <label htmlFor="coach-question">
              자기소개서 문항
            </label>

            <textarea
              id="coach-question"
              rows={2}
              value={question}
              maxLength={1000}
              disabled={loading}
              onChange={(e) =>
                setQuestion(e.target.value)
              }
              placeholder="자기소개서 문항을 입력해 주세요."
            />

          </div>


          <div className="coach-field">

            <label htmlFor="coach-length">
              글자 수 제한
            </label>

            <select
              id="coach-length"
              value={maxLength}
              disabled={loading}
              onChange={(e) =>
                setMaxLength(Number(e.target.value))
              }
            >
              <option value={300}>300자</option>
              <option value={500}>500자</option>
              <option value={700}>700자</option>
              <option value={1000}>1,000자</option>
              <option value={1200}>1,200자</option>
              <option value={1500}>1,500자</option>
              <option value={2000}>2,000자</option>
              <option value={3000}>3,000자</option>
              <option value={5000}>5,000자</option>
            </select>

          </div>


          <div className="coach-field">

            <label htmlFor="coach-cover-letter">
              자기소개서
            </label>

            <textarea
              id="coach-cover-letter"
              className="coach-cover-letter"
              rows={10}
              value={coverLetter}
              maxLength={10000}
              disabled={loading}
              onChange={(e) =>
                setCoverLetter(e.target.value)
              }
              placeholder="작성한 자기소개서를 입력해 주세요."
            />

            <div
              className={`coach-character-count ${
                characterCount > maxLength
                  ? "over-limit"
                  : ""
              }`}
            >
              {characterCount.toLocaleString()} /
              {" "}
              {maxLength.toLocaleString()}자
            </div>

          </div>


          <button
            type="button"
            className="coach-primary-button"
            onClick={handleReview}
            disabled={
              loading ||
              !question.trim() ||
              !coverLetter.trim()
            }
          >

            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="loading-spinner"
                />
                자기소개서 분석 중...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                AI 자기소개서 분석
              </>
            )}

          </button>

        </section>

      )}


      {/* STEP 02. 분석 결과 */}
      {stage === "review" && review && (

        <>

          <section className="coach-panel">

            <h2>자기소개서 분석 결과</h2>

            <div className="coach-question-summary">

              <span>자기소개서 문항</span>

              <p>{question}</p>

            </div>


            <div className="coach-scores">

              <ScoreBar
                label="직무 연관성"
                score={review.scores.job_relevance}
              />

              <ScoreBar
                label="경험의 구체성"
                score={review.scores.specificity}
              />

              <ScoreBar
                label="기업 맞춤성"
                score={review.scores.company_fit}
              />

              <ScoreBar
                label="논리 및 전달력"
                score={review.scores.communication}
              />

            </div>


            <div className="coach-summary">

              <Sparkles size={18} />

              <div>
                <strong>AI 코칭 의견</strong>
                <p>{review.summary}</p>
              </div>

            </div>

          </section>


          {/* Strengths */}
          <section className="coach-panel">

            <h2 className="coach-section-title">
              <CheckCircle2
                size={20}
                className="coach-success-icon"
              />
              나의 강점
            </h2>

            <ul className="coach-feedback-list">

              {review.strengths.map((item, index) => (
                <li key={index}>{item}</li>
              ))}

            </ul>

          </section>


          {/* Improvements */}
          <section className="coach-panel">

            <h2 className="coach-section-title">
              <ClipboardList size={20} />
              보완하면 좋은 부분
            </h2>

            <ul className="coach-feedback-list">

              {review.improvements.map((item, index) => (
                <li key={index}>{item}</li>
              ))}

            </ul>

          </section>


          {/* Coaching Question */}
          <section className="coach-panel coach-question-panel">

            <h2 className="coach-section-title">
              <MessageCircle size={20} />
              AI 코칭 질문
            </h2>

            <div className="coach-question-text">
              {review.coaching_question}
            </div>

            <textarea
              rows={5}
              value={additionalExperience}
              maxLength={5000}
              disabled={loading}
              onChange={(e) =>
                setAdditionalExperience(e.target.value)
              }
              placeholder="나의 경험, 역할, 성과 등을 추가로 입력해 주세요."
            />

            <div className="coach-character-count">
              {Array.from(additionalExperience).length}자
            </div>

            <p className="coach-helper">
              추가 경험을 입력하면 더욱 구체적인
              자기소개서를 작성할 수 있습니다.
            </p>

            <button
              type="button"
              className="coach-primary-button"
              onClick={handleRefine}
              disabled={loading}
            >

              {loading ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="loading-spinner"
                  />
                  자기소개서 개선 중...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  자기소개서 개선하기
                </>
              )}

            </button>

            <button
              type="button"
              className="coach-secondary-button"
              onClick={handleEdit}
              disabled={loading}
            >
              기존 자기소개서 수정
            </button>

          </section>

        </>

      )}


      {/* STEP 03. 개선 결과 */}
      {stage === "refine" && revision && (

        <>

          <section className="coach-panel">

            <h2 className="coach-section-title">

              <CheckCircle2
                size={22}
                className="coach-success-icon"
              />

              자기소개서 개선 결과

            </h2>


            <div className="coach-revised-text">
              {revision.revised_text}
            </div>


            <div
              className={`coach-character-count ${
                !revision.within_limit
                  ? "over-limit"
                  : ""
              }`}
            >

              {revision.character_count.toLocaleString()}
              {" / "}
              {revision.max_length.toLocaleString()}자

            </div>


            {!revision.within_limit && (

              <p className="coach-warning">
                지정된 글자 수를 초과했습니다.
                내용을 수정하거나 다시 개선해 주세요.
              </p>

            )}


            <button
              type="button"
              className="coach-primary-button"
              onClick={handleCopy}
            >

              {copied ? (
                <>
                  <Check size={18} />
                  복사 완료
                </>
              ) : (
                <>
                  <Copy size={18} />
                  자기소개서 복사
                </>
              )}

            </button>

          </section>


          <section className="coach-panel">

            <h2 className="coach-section-title">
              <Sparkles size={20} />
              주요 개선 사항
            </h2>

            <ul className="coach-feedback-list">

              {revision.changes.map((item, index) => (
                <li key={index}>{item}</li>
              ))}

            </ul>

          </section>


          <div className="coach-result-actions">

            <button
              type="button"
              className="coach-secondary-button"
              onClick={() => {
                setStage("review");
                setError("");
                setCopied(false);
              }}
            >
              다시 개선하기
            </button>

            <button
              type="button"
              className="coach-secondary-button"
              onClick={handleReanalysis}
            >
              <RotateCcw size={16} />
              개선 결과 재분석
            </button>

          </div>

        </>

      )}


      {/* Error */}
      {error && (

        <div className="coach-error" role="alert">
          {error}
        </div>

      )}


      {/* Disclaimer */}
      <p className="coach-disclaimer">

        AI 분석 결과는 참고용이며 실제 채용 결과를
        보장하지 않습니다. 최종 자기소개서는
        반드시 본인이 확인해 주세요.

      </p>

    </div>

  );
}
