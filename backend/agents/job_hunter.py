
import os
import json
import tempfile

from uuid import uuid4
from db.job import save_search_results

from pathlib import Path
from threading import Lock

from schemas.job import Job
from schemas.profile import CareerProfile

from services.search import search_jobs
from services.job_parser import parse_jobs

from db.job import (
    save_jobs as db_save_jobs,
    get_jobs as db_get_jobs,
    get_job as db_get_job
)


DATA_DIR = (
    Path(__file__).resolve().parents[1]
    / "data"
)

MOCK_FILE = DATA_DIR / "jobs.json"
REAL_FILE = DATA_DIR / "real_jobs.json"

FILE_LOCK = Lock()


# 저장 방식 확인
def get_storage() -> str:

    storage = os.getenv(
        "JOB_STORAGE",
        "json"
    ).strip().lower()

    if storage not in ("json", "supabase"):
        raise ValueError(
            f"Invalid JOB_STORAGE: {storage}"
        )

    return storage


# JSON 파일 조회
def load_jobs(path: Path) -> list[Job]:

    if not path.exists():
        return []

    with path.open("r", encoding="utf-8") as file:

        data = json.load(file)

    return [
        Job.model_validate(item)
        for item in data
    ]


# 채용공고 저장
def save_jobs(jobs: list[Job]):

    if not jobs:
        return

    # Supabase 저장
    if get_storage() == "supabase":

        saved = db_save_jobs(jobs)

        print(
            f"[Job Hunter] Supabase saved: "
            f"{saved} jobs"
        )

        return

    # 기존 JSON 저장
    DATA_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    with FILE_LOCK:

        existing = {
            job.id: job
            for job in load_jobs(REAL_FILE)
        }

        for job in jobs:
            existing[job.id] = job

        data = [
            job.model_dump(mode="json")
            for job in existing.values()
        ]

        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=DATA_DIR,
            delete=False
        ) as file:

            json.dump(
                data,
                file,
                ensure_ascii=False,
                indent=2
            )

            temp_path = Path(file.name)

        temp_path.replace(REAL_FILE)

    print(
        f"[Job Hunter] JSON saved: "
        f"{len(jobs)} jobs"
    )


# 실제 채용공고 수집
def collect_jobs(
    profile: CareerProfile,
    include_details: bool = False
) -> list[Job] | dict:

    """
    사용자 Career Profile을 기반으로 실제 채용공고 수집

    처리 과정:
        1. Tavily API를 통한 채용공고 검색
        2. 전체 검색 결과 저장
        3. LLM 기반 유효 채용공고 추출
        4. 채용공고 및 검색 통계 반환

    Args:
        profile: 사용자 Career Profile
        include_details: 검색 통계 및 상세 결과 포함 여부

    Returns:
        False: 유효 채용공고 목록 (list[Job])
        True: 검색 통계 및 채용공고 상세 정보 (dict)
    """

    print("[Job Hunter] Searching jobs...")

    # 1. 사용자 프로필 기반 채용공고 검색
    search_results = search_jobs(profile)

    print(
        f"[Job Hunter] Search results: "
        f"{len(search_results)}"
    )

    # 2. 검색 결과가 없는 경우
    # include_details에 따라 반환 데이터 구조 유지
    if not search_results:

        if include_details:
            return {
                "searched_jobs": 0,
                "search_results": [],
                "jobs": [],
                "search_run_id": None
            }

        return []

    # 3. 검색 회차 ID 초기화
    # JSON 저장 방식에서는 검색 회차 ID를 사용하지 않음
    search_run_id = None

    # 4. Supabase 저장 방식
    if get_storage() == "supabase":

        # 검색 회차별 고유 ID 생성
        search_run_id = str(uuid4())

        print(
            f"[Job Hunter] Search Run ID: "
            f"{search_run_id}"
        )

        # 전체 검색 결과를 Supabase에 저장
        # LLM 추출 대상 여부와 관계없이 모든 결과 기록
        save_search_results(
            search_results,
            search_run_id
        )

        # LLM 기반 채용공고 추출
        # LLM 입력 대상 및 추출 결과, 처리 상태 기록
        jobs = parse_jobs(
            search_results,
            search_run_id=search_run_id
        )

    # 5. 기존 JSON 저장 방식
    else:

        # LLM 기반 채용공고 추출
        jobs = parse_jobs(search_results)

        # 추출된 유효 채용공고를 JSON 파일에 저장
        save_jobs(jobs)

    print(
        f"[Job Hunter] Extracted jobs: "
        f"{len(jobs)}"
    )

    # 6. 검색 통계 및 상세 결과 반환
    # Job Briefing의 검색 통계 및 목록 필터링에 활용
    if include_details:

        return {
            "searched_jobs": len(search_results),
            "search_results": search_results,
            "jobs": jobs,
            "search_run_id": search_run_id
        }

    # 7. 기본 채용공고 목록 반환
    # 기존 Job Matcher 및 get_jobs() 호출 방식 유지
    return jobs


# 채용공고 목록 조회
def get_jobs(
    profile: CareerProfile | None = None
) -> list[Job]:

    source = os.getenv(
        "JOB_SOURCE",
        "mock"
    ).strip().lower()

    if source == "search":

        # 프로필 기반 신규 채용공고 수집
        if profile is not None:
            return collect_jobs(profile)

        # Supabase 저장 데이터 조회
        if get_storage() == "supabase":

            jobs = db_get_jobs(limit=100)

            print(
                f"[Job Hunter] Supabase loaded: "
                f"{len(jobs)} jobs"
            )

            return jobs

        # 기존 JSON 데이터 조회
        return load_jobs(REAL_FILE)

    # Mock 데이터 조회
    return load_jobs(MOCK_FILE)


# 채용공고 상세 조회
def get_job(job_id: str) -> Job | None:

    # Supabase 조회
    if get_storage() == "supabase":

        job = db_get_job(job_id)

        if job is not None:
            return job

        # Mock 데이터 조회
        jobs = load_jobs(MOCK_FILE)

    else:

        # 기존 JSON 데이터 조회
        jobs = (
            load_jobs(REAL_FILE)
            + load_jobs(MOCK_FILE)
        )

    return next(
        (
            job for job in jobs
            if job.id == job_id
        ),
        None
    )
