import hashlib

from typing import Optional
from datetime import datetime, timezone, date
from urllib.parse import urlparse

from db.client import get_table
from schemas.job import Job


TABLE_NAME = "jobs"


def create_job_id(url: str) -> str:

    value = hashlib.sha256(
        url.encode("utf-8")
    ).hexdigest()[:16]

    return f"real-{value}"


# 채용공고 저장 및 갱신
def save_jobs(jobs: list[Job]) -> int:

    if not jobs:
        return 0

    records = [
        {
            **job.model_dump(mode="json"),
            "processing_status": "extracted",
            "is_valid_job": job.status != "closed",
        }
        for job in jobs
    ]

    response = (
        get_table(TABLE_NAME)
        .upsert(
            records,
            on_conflict="id"
        )
        .execute()
    )

    return len(response.data)


# 채용공고 목록 조회
def get_jobs(
    limit: int = 100,
    status: str | None = None
) -> list[Job]:

    query = (
        get_table(TABLE_NAME)
        .select("*")
        .eq("is_valid_job", True)
        .neq("status", "closed")
        .or_(
            f"deadline.is.null,"
            f"deadline.gte.{date.today().isoformat()}"
        )
    )

    if status:
        query = query.eq("status", status)

    response = (
        query
        .order("collected_at", desc=True)
        .limit(limit)
        .execute()
    )

    return [
        Job.model_validate(row)
        for row in response.data
    ]


# 채용공고 상세 조회
def get_job(job_id: str) -> Job | None:

    response = (
        get_table(TABLE_NAME)
        .select("*")
        .eq("id", job_id)
        .eq("is_valid_job", True)
        .neq("status", "closed")
        .or_(
            f"deadline.is.null,"
            f"deadline.gte.{date.today().isoformat()}"
        )
        .limit(1)
        .execute()
    )

    if not response.data:
        return None

    return Job.model_validate(
        response.data[0]
    )

# 채용공고 상태 변경
def update_job_status(
    job_id: str,
    status: str
) -> bool:

    if status not in [
        "open",
        "closed",
        "unknown"
    ]:
        raise ValueError("Invalid job status")

    response = (
        get_table(TABLE_NAME)
        .update({"status": status})
        .eq("id", job_id)
        .execute()
    )

    return bool(response.data)


# 채용공고 삭제
def delete_job(job_id: str) -> bool:

    response = (
        get_table(TABLE_NAME)
        .delete()
        .eq("id", job_id)
        .execute()
    )

    return bool(response.data)


# 전체 채용공고 수 조회
def count_jobs() -> int:

    response = (
        get_table(TABLE_NAME)
        .select("id", count="exact")
        .limit(1)
        .execute()
    )

    return response.count or 0


def save_search_results(
    search_results: list[dict],
    search_run_id: str
) -> int:

    saved = 0

    for item in search_results:

        url = item.get("url")

        if not url:
            continue

        job_id = create_job_id(url)

        existing = (
            get_table(TABLE_NAME)
            .select("id")
            .eq("id", job_id)
            .limit(1)
            .execute()
        )

        record = {
            "processing_status": "searched",
            "search_run_id": search_run_id,
            "search_title": item.get("title", ""),
            "search_content": item.get("content"),
            "search_raw_content": item.get("raw_content"),
            "search_score": item.get("score"),
            "search_query": item.get("search_query"),
            "search_rank": item.get("search_rank"),
            "is_llm_input": False,
            "llm_input_content": None,
            "processing_reason": None,
            "collected_at": datetime.now(
                timezone.utc
            ).isoformat(),
        }

        if existing.data:

            # 기존에 추출한 채용공고 정보 유지
            (
                get_table(TABLE_NAME)
                .update(record)
                .eq("id", job_id)
                .execute()
            )

        else:

            record.update({
                "id": job_id,
                "company": "미확인",
                "title": item.get("title") or "미확인",
                "source_url": url,
                "source": urlparse(url).netloc,
                "status": "unknown",
                "is_mock": False,
                "is_valid_job": False,
            })

            (
                get_table(TABLE_NAME)
                .insert(record)
                .execute()
            )

        saved += 1

    print(
        f"[Job DB] Search saved: {saved}"
    )

    return saved


# LLM 입력 데이터 저장


def mark_llm_inputs(
    payload: list[dict],
    search_run_id: str
) -> int:

    updated = 0

    for item in payload:

        job_id = create_job_id(item["url"])

        response = (
            get_table(TABLE_NAME)
            .update({
                "processing_status": "input",
                "is_llm_input": True,
                "llm_input_content": item["content"],
                "processing_reason": None,
            })
            .eq("id", job_id)
            .eq("search_run_id", search_run_id)
            .execute()
        )

        updated += len(response.data)

    print(
        f"[Job DB] LLM input saved: {updated}"
    )

    return updated


# 추출 성공 데이터 저장


def save_extracted_job(
    job: Job,
    search_run_id: str
) -> bool:

    record = job.model_dump(mode="json")

    record.update({
        "processing_status": "extracted",
        "is_valid_job": True,
        "processing_reason": None,
        "extracted_at": datetime.now(
            timezone.utc
        ).isoformat(),
    })

    response = (
        get_table(TABLE_NAME)
        .update(record)
        .eq("id", job.id)
        .eq("search_run_id", search_run_id)
        .execute()
    )

    return bool(response.data)

# 추출 제외 및 오류 상태 저장


def update_processing_status(
    job_id: str,
    search_run_id: str,
    processing_status: str,
    reason: str | None = None,
    invalidate: bool = False
) -> bool:

    record = {
        "processing_status": processing_status,
        "processing_reason": reason,
    }

    if invalidate:

        record.update({
            "is_valid_job": False,
            "status": "closed",
        })

    response = (
        get_table(TABLE_NAME)
        .update(record)
        .eq("id", job_id)
        .eq("search_run_id", search_run_id)
        .execute()
    )

    return bool(response.data)

