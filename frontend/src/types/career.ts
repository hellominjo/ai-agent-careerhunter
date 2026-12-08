export interface CareerProfile {
  employment_type: string;
  target_role: string;
  experience: string;
  region: string;
  expected_salary: string;
  career_summary: string;
}

export interface ProfileResponse {
  status: string;
  profile: CareerProfile;
}

export interface Job {
  id: string;
  company: string;
  title: string;
  region: string;
  min_experience: number | null;
  source?: string;
  deadline?: string | null;
  collected_at?: string | null;
  status?: string;
  employment_type: string;
  skills: string[];
  keywords: string[];
  description: string;
  source_url: string | null;
  is_mock: boolean;
}

export interface JobMatch extends Job {
  match_score: number;
  reason: string;
  strengths: string[];
  gaps: string[];
  unknown_requirements: string[];
}

export interface JobMatchResponse {
  searched_jobs: number;
  total_jobs: number;
  matched_jobs: number;
  recommended_jobs: number;

  ai_summary: string;

  search_results: SearchResult[];
  analyzed_list: JobMatch[];
  matched_list: JobMatch[];

  jobs: JobMatch[];
  is_mock: boolean;
}

export interface CoachingRequest {
  job_id: string;
  profile: CareerProfile;
  question: string;
  cover_letter: string;
  max_length: number;
  additional_experience: string;
}

export interface CoachingScores {
  job_relevance: number;
  specificity: number;
  company_fit: number;
  communication: number;
}

export interface CoachingReview {
  scores: CoachingScores;
  summary: string;
  strengths: string[];
  improvements: string[];
  coaching_question: string;
}

export interface CoachingRefineResponse {
  revised_text: string;
  changes: string[];
  character_count: number;
  max_length: number;
  within_limit: boolean;
}

export interface SearchResult {
  title: string;
  url: string;
  content?: string;

  // 검색 정보
  source?: string;
  search_query?: string;
  search_rank?: number;
  query_rank?: number;

  // 분석 상태 정보
  processing_status?: string;
  processing_reason?: string | null;
  is_llm_input?: boolean;
}