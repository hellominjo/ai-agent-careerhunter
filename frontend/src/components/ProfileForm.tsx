
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";

import type { CareerProfile } from "@/types/career";
import { createProfile } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

const employmentTypes = ["신입", "경력직", "인턴"];

const experienceOptions = [
  "신입",
  "1~3년",
  "4~7년",
  "8~11년",
  "12년 이상",
];

const initialProfile: CareerProfile = {
  employment_type: "경력직",
  target_role: "",
  experience: "",
  region: "",
  expected_salary: "",
  career_summary: "",
};

interface ProfileFormProps {
  mode?: "create" | "edit";
  defaultProfile?: CareerProfile;
  onSaved?: (profile: CareerProfile) => void;
  onCancel?: () => void;
}

export default function ProfileForm({
  mode = "create",
  defaultProfile,
  onSaved,
  onCancel,
}: ProfileFormProps) {

  const router = useRouter();

  // 인증 상태 확인
  const { user, loading: authLoading } = useAuth();

  const [profile, setProfile] =
    useState<CareerProfile>(
      defaultProfile ?? initialProfile
  );

  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 프로필 입력값 업데이트
  const updateProfile = (
    key: keyof CareerProfile,
    value: string
  ) => {
    setProfile((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "employment_type" && value === "신입"
        ? { experience: "신입" }
        : {}),
    }));
  };

  // 프로필 제출
  
const handleSubmit = async (
  e: FormEvent<HTMLFormElement>
) => {
  e.preventDefault();

  if (loading || authLoading) return;

  if (isEdit && !user) {
    setError("로그인이 필요한 기능입니다.");
    return;
  }

  if (
    !profile.target_role.trim() ||
    !profile.experience ||
    !profile.region.trim()
  ) {
    setError(
      "희망 직무, 경력, 근무 지역을 입력해 주세요."
    );
    return;
  }

  setLoading(true);
  setError("");

  try {
    let savedProfile: CareerProfile = profile;

    // 회원만 DB 저장
    if (user) {
      const result = await createProfile(profile);
      savedProfile = result.profile;
    }

    sessionStorage.setItem(
      "career_profile",
      JSON.stringify(savedProfile)
    );

    sessionStorage.removeItem("selected_job");

    // 프로필 수정 모드
    if (isEdit) {
      if (onSaved) {
        onSaved(savedProfile);
      } else {
        router.push("/");
      }

      return;
    }

    // 신규 프로필 등록 모드
    router.push("/results");

  } catch (err) {
    setError(
      "정보를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요."
    );
    console.error(err);

  } finally {
    setLoading(false);
  }
};


  return (
    <section className="profile-container">

      {/* Title */}
      <div className="profile-intro">

        <span className="profile-eyebrow">
          {isEdit ? "MY CAREER PROFILE" : "YOUR AI HEADHUNTER"}
        </span>

        <h1>
          {isEdit ? (
            "나의 Career Profile 수정"
          ) : (
            <>
              당신에게 맞는 기회,
              <br />
              먼저 찾아드립니다.
            </>
          )}
        </h1>

        <p>
          {isEdit ? (
            "현재 경력과 희망하는 직무 정보를 업데이트해 주세요."
          ) : (
            <>
              수많은 채용공고를 직접 찾아보지 마세요.
              <br />
              AI 헤드헌터가 당신에게 맞는 기회를 발견합니다.
            </>
          )}
        </p>

      </div>

      <form
        className="profile-form"
        onSubmit={handleSubmit}
      >

        {/* 지원 유형 */}
        <div className="form-group">
          <span
            className="form-label"
            id="employment-label"
          >
            어떤 취업을 준비하고 있나요?
          </span>

          <div
            className="employment-options"
            role="radiogroup"
            aria-labelledby="employment-label"
          >
            {employmentTypes.map((type) => (
              <label
                key={type}
                className={`employment-option ${
                  profile.employment_type === type
                    ? "selected"
                    : ""
                }`}
              >
                <input
                  type="radio"
                  name="employment_type"
                  value={type}
                  checked={
                    profile.employment_type === type
                  }
                  onChange={(e) =>
                    updateProfile(
                      "employment_type",
                      e.target.value
                    )
                  }
                />

                <span>{type}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 희망 직무 */}
        <div className="form-group">
          <label htmlFor="target_role">
            희망 직무
          </label>

          <input
            id="target_role"
            type="text"
            placeholder="예: AI PM, AX 전략, 서비스 기획"
            value={profile.target_role}
            onChange={(e) =>
              updateProfile(
                "target_role",
                e.target.value
              )
            }
            required
          />
        </div>

        {/* 경력 및 근무 지역 */}
        <div className="form-row">

          <div className="form-group">
            <label htmlFor="experience">
              경력
            </label>

            <select
              id="experience"
              value={profile.experience}
              onChange={(e) =>
                updateProfile(
                  "experience",
                  e.target.value
                )
              }
              required
            >
              <option value="" disabled>
                경력을 선택해 주세요
              </option>

              {experienceOptions.map((option) => (
                <option
                  key={option}
                  value={option}
                >
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="region">
              희망 근무 지역
            </label>

            <input
              id="region"
              type="text"
              placeholder="예: 서울, 경기, 원격근무"
              value={profile.region}
              onChange={(e) =>
                updateProfile(
                  "region",
                  e.target.value
                )
              }
              required
            />
          </div>

        </div>

        {/* 희망 연봉 */}
        <div className="form-group">
          <label htmlFor="expected_salary">
            희망 연봉 <span>(선택)</span>
          </label>

          <input
            id="expected_salary"
            type="text"
            placeholder="예: 6,000만 원 이상"
            value={profile.expected_salary}
            onChange={(e) =>
              updateProfile(
                "expected_salary",
                e.target.value
              )
            }
          />
        </div>

        {/* 주요 경력 */}
        <div className="form-group">
          <label htmlFor="career_summary">
            나의 경력 및 주요 경험 <span>(선택)</span>
          </label>

          <textarea
            id="career_summary"
            rows={5}
            maxLength={3000}
            placeholder="이력서 내용이나 보유 역량, 주요 프로젝트 경험을 입력해 주세요."
            value={profile.career_summary}
            onChange={(e) =>
              updateProfile(
                "career_summary",
                e.target.value
              )
            }
          />

          <div className="character-count">
            {profile.career_summary.length.toLocaleString()}
            / 3,000
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

      {/* Submit */}
      <div className="profile-actions">

      {/* 수정 모드에서만 취소 버튼 표시 */}
      {isEdit && onCancel && (
        <button
          type="button"
          className="profile-cancel"
          onClick={onCancel}
          disabled={loading || authLoading}
        >
          취소
        </button>
      )}

    {/* 저장 및 검색 버튼 */}
      <button
        type="submit"
        className="profile-submit"
        disabled={loading || authLoading}
      >
        {loading || authLoading ? (
          <>
            <LoaderCircle
              size={20}
              className="loading-spinner"
            />

            {authLoading
              ? "사용자 정보를 확인하고 있어요"
              : isEdit
                ? "프로필을 저장하고 있어요"
                : "프로필을 분석하고 있어요"}
          </>
        ) : (
          <>
            {isEdit
              ? "프로필 저장하기"
              : "나에게 맞는 채용공고 찾기"}

            {!isEdit && <ArrowRight size={20} />}
          </>
        )}
      </button>

    </div>

      {/* 회원 및 비회원 안내 */}
      <p className="profile-footer">
        {user
          ? "입력한 프로필은 내 계정에 저장됩니다."
          : "회원가입 없이 무료로 시작하세요."}
      </p>

      </form>
    </section>
  );
}
