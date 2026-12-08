import { getAuthHeaders } from "@/lib/auth";

import type {
  CareerProfile,
  ProfileResponse,
  JobMatchResponse,
  CoachingRequest,
  CoachingReview,
  CoachingRefineResponse,
} from "@/types/career";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";


export async function createProfile(
  profile: CareerProfile
): Promise<ProfileResponse> {

  const response = await fetch(`${API_URL}/api/profile`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify(profile),
  });

  if (!response.ok) {
    throw new Error("프로필 저장에 실패했습니다.");
  }

  return response.json();
}

// 로그인 사용자 및 프로필 등록 여부 확인
export async function getCurrentUser(
  signal?: AbortSignal
): Promise<AuthMeResponse> {

  const response = await fetch(
    `${API_URL}/api/auth/me`,
    {
      method: "GET",
      headers: await getAuthHeaders(),
      cache: "no-store",
      signal,
    }
  );

 if (!response.ok) {
  const detail = await response.text();

  console.error("getCurrentUser API Error:", {
    status: response.status,
    statusText: response.statusText,
    detail,
  });

  throw new Error(
    `사용자 정보를 확인할 수 없습니다. (${response.status})`
  );
}
  return response.json();
}

// 기존 Career Profile 조회
export async function getProfile(
  signal?: AbortSignal
): Promise<CareerProfile | null> {

  const response = await fetch(
    `${API_URL}/api/profile`,
    {
      method: "GET",
      headers: await getAuthHeaders(),
      cache: "no-store",
      signal,
    }
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("프로필 조회에 실패했습니다.");
  }

  return response.json();
}


export async function matchJobs(
  profile: CareerProfile,
  signal?: AbortSignal
): Promise<JobMatchResponse> {

  const response = await fetch(
    `${API_URL}/api/jobs/match`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profile),
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Job Matching Error: ${response.status}`
    );
  }

  return response.json();
}

// 자기소개서 분석
export async function reviewCoverLetter(
  request: CoachingRequest
): Promise<CoachingReview> {

  const response = await fetch(
    `${API_URL}/api/coaching/review`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Coaching Review Error: ${response.status}`
    );
  }

  return response.json();
}


// 자기소개서 개선
export async function refineCoverLetter(
  request: CoachingRequest
): Promise<CoachingRefineResponse> {

  const response = await fetch(
    `${API_URL}/api/coaching/refine`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Coaching Refine Error: ${response.status}`
    );
  }

  return response.json();
}

export interface AuthMeResponse {
  user_id: string;
  has_profile: boolean;
}