import os
import json

from pathlib import Path

from dotenv import load_dotenv

from services.llm import generate_structured
from schemas.job import AIJobMatchingResult

from agents.job_hunter import get_jobs, collect_jobs

load_dotenv()

PROMPT_DIR = (
    Path(__file__).resolve().parents[1]
    / "prompts"
)

from schemas.profile import CareerProfile
from schemas.job import Job, JobMatch, JobMatchResponse
from agents.job_hunter import get_jobs

EXPERIENCE_MAP = {
    "신입": 0,
    "1~3년": 1,
    "4~7년": 4,
    "8~11년": 8,
    "12년 이상": 12
}


def calculate_match(
    profile: CareerProfile,
    job: Job
) -> JobMatch:

    score = 0
    strengths = []
    gaps = []
    unknown_requirements = []

    target_role = profile.target_role.lower()
    career_summary = profile.career_summary.lower()

    # 1. 직무 연관성: 30점
    role_matches = [
        keyword
        for keyword in job.keywords
        if keyword.lower() in target_role
    ]

    if role_matches:
        score += 30
        strengths.append(
            "희망 직무와 채용 직무의 연관성이 높습니다."
        )
    else:
        gaps.append("희망 직무와의 연관성 확인이 필요합니다.")

    # 2. 보유 역량: 25점
    matched_skills = [
        skill
        for skill in job.skills
        if skill.lower() in career_summary
    ]

    if job.skills:
        score += round(
            len(matched_skills) / len(job.skills) * 25
        )

    if matched_skills:
        strengths.append(
            f"보유 역량 일치: {', '.join(matched_skills)}"
        )

    if not career_summary.strip():
        unknown_requirements.append(
            "주요 경력 및 보유 역량 미입력"
        )

    # 3. 경력 충족 여부: 20점
    experience = EXPERIENCE_MAP.get(
        profile.experience
    )

    if job.min_experience is None:
        unknown_requirements.append( "최소 경력 조건 확인 필요")
    elif experience >= job.min_experience:
        score += 20
        strengths.append("최소 경력 요건을 충족합니다.")
    else:
        gaps.append(
            f"최소 {job.min_experience}년 경력 요건 확인 필요"
        )

    # 4. 근무 지역: 15점
    if job.region in profile.region:
        score += 15
        strengths.append("희망 근무 지역과 일치합니다.")
    else:
        gaps.append("희망 근무 지역과 차이가 있습니다.")

    # 5. 지원 유형: 10점
    if profile.employment_type == job.employment_type:
        score += 10
    else:
        gaps.append("희망 지원 유형과 차이가 있습니다.")

    # 확인할 수 없는 정보
    if profile.expected_salary:
        unknown_requirements.append(
            "채용공고 내 연봉 정보 없음"
        )

    reason = (
        " ".join(strengths[:2])
        if strengths
        else "추가적인 직무 및 경력 확인이 필요합니다."
    )

    return JobMatch(
        **job.model_dump(),
        match_score=min(score, 100),
        reason=reason,
        strengths=strengths,
        gaps=gaps,
        unknown_requirements=unknown_requirements
    )


def match_jobs(
    profile: CareerProfile
) -> JobMatchResponse:

    # 채용공고 검색 모드 확인
    is_mock = (
        os.getenv("JOB_SOURCE", "mock").lower()
        != "search"
    )

    # 전체 검색 결과 초기화
    searched_jobs = 0
    search_results = []

    # Mock 채용공고 사용
    if is_mock:
        jobs = get_jobs(profile)

    # 실제 채용공고 검색
    else:
        collection = collect_jobs(
            profile,
            include_details=True
        )

        # 전체 검색 건수 및 검색 결과
        searched_jobs = collection["searched_jobs"]
        search_results = collection["search_results"]

        # LLM이 추출한 유효 채용공고
        jobs = collection["jobs"]

    # 검색 및 분석 대상 건수 확인
    print(f"[Job Matcher] Searched: {searched_jobs}")
    print(f"[Job Matcher] Jobs: {len(jobs)}")

    mode = os.getenv(
        "JOB_MATCHING_MODE",
        "rule"
    ).lower()

    print(f"[Job Matcher] Mode: {mode}")
    print(f"[Job Matcher] Jobs: {len(jobs)}")

    if mode == "llm":

        results, summary = calculate_ai_matches(
            profile,
            jobs
        )

    else:

        results = [
            calculate_match(profile, job)
            for job in jobs
        ]

        summary = (
            "입력하신 희망 직무와 경력을 "
            "기준으로 채용공고를 분석했습니다."
        )

    results.sort(
        key=lambda job: job.match_score,
        reverse=True
    )

    # 맞춤 공고 필터링 (매칭 점수 50점 이상)
    # matched = [
    #     job for job in results
    #     if job.match_score >= 50
    # ]
    # 우선 추천 공고 (상위 3개)
    # recommended = matched[:3]

    # 맞춤 공고 및 우선 추천 기준
    match_min_score = int(os.getenv("JOB_MATCH_MIN_SCORE", "70"))
    recommend_min_score = int(os.getenv("JOB_RECOMMEND_MIN_SCORE", "85"))
    recommend_max_count = int(os.getenv("JOB_RECOMMEND_MAX_COUNT", "3"))

    # 매칭 점수 기준 내림차순 정렬
    results.sort(
        key=lambda job: job.match_score,
        reverse=True
    )

    # 맞춤 공고: 기준 점수 이상
    matched = [
        job for job in results
        if job.match_score >= match_min_score
    ]

    # 우선 추천: 높은 적합도를 가진 공고
    recommended = [
        job for job in matched
        if job.match_score >= recommend_min_score
    ][:recommend_max_count]

    if not recommended:
        summary = (
            "현재 조건에 맞는 추천 채용공고가 없습니다. "
            "희망 직무 또는 근무 지역을 조정해 보세요."
        )

    # 채용공고 매칭 및 검색 통계 반환
    return JobMatchResponse(
         
        searched_jobs=searched_jobs, # Tavily 전체 검색 건수        
        total_jobs=len(jobs), # 유효 채용공고 건수        
        matched_jobs=len(matched), # 맞춤 채용공고 건수        
        recommended_jobs=len(recommended), # 우선 추천 채용공고 건수        
        ai_summary=summary, # AI 헤드헌터 종합 의견        
        search_results=search_results, # 전체 검색 결과 목록        
        analyzed_list=results, # AI 적합도 분석 완료 목록
        matched_list=matched,  # 맞춤 채용공고 목록      
        jobs=recommended,   # 우선 추천 채용공고 목록
        is_mock=is_mock
    )

def calculate_ai_matches(
    profile: CareerProfile,
    jobs: list[Job]
) -> tuple[list[JobMatch], str]:

    if not jobs:
        return [], "현재 조회된 채용공고가 없습니다."

    system_prompt = (
        PROMPT_DIR / "job_matching.md"
    ).read_text(encoding="utf-8")

    payload = {
        "profile": profile.model_dump(),
        "jobs": [
            job.model_dump()
            for job in jobs
        ]
    }

    user_prompt = json.dumps(
        payload,
        ensure_ascii=False
    )

    response = generate_structured(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        response_schema=AIJobMatchingResult
    )

    evaluations = {
        item.job_id: item
        for item in response.evaluations
    }

    expected_ids = {job.id for job in jobs}

    if (
        set(evaluations) != expected_ids
        or len(response.evaluations) != len(jobs)
    ):
        raise RuntimeError(
            "Invalid job evaluation IDs"
        )

    results = []

    for job in jobs:

        evaluation = evaluations[job.id]

        score = (
            evaluation.role_score
            + evaluation.skill_score
            + evaluation.experience_score
            + evaluation.region_score
            + evaluation.employment_score
        )

        results.append(
            JobMatch(
                **job.model_dump(),
                match_score=score,
                reason=evaluation.reason,
                strengths=evaluation.strengths,
                gaps=evaluation.gaps,
                unknown_requirements=(
                    evaluation.unknown_requirements
                )
            )
        )

    return results, response.summary