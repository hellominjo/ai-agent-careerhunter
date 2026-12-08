
import os
import json
import hashlib

from datetime import datetime, timezone, date
from pathlib import Path
from urllib.parse import urlparse

from services.llm import generate_structured

from schemas.job import (
    Job,
    JobExtractionResult
)

from db.job import (
    mark_llm_inputs,
    save_extracted_job,
    update_processing_status,
)


PROMPT_DIR = (
    Path(__file__).resolve().parents[1]
    / "prompts"
)


def create_job_id(url: str) -> str:

    value = hashlib.sha256(
        url.encode("utf-8")
    ).hexdigest()[:16]

    return f"real-{value}"


def parse_jobs(
    search_results: list[dict],
    search_run_id: str | None = None
) -> list[Job]:

    if not search_results:
        return []

    tracking = search_run_id is not None

    system_prompt = (
        PROMPT_DIR / "job_extraction.md"
    ).read_text(encoding="utf-8")

    max_input = int(
        os.getenv("JOB_LLM_MAX_INPUT", "10")
    )

    max_content = int(
        os.getenv("JOB_LLM_MAX_CONTENT", "4000")
    )

    selected = search_results[:max_input]

    payload = []

    for index, item in enumerate(selected):

        content = (
            item.get("raw_content")
            or item.get("content")
            or ""
        )

        payload.append({
            "index": index,
            "title": item.get("title", ""),
            "url": item.get("url", ""),
            "content": content[:max_content],
        })

    # LLM 입력 데이터 기록
    if tracking:

        mark_llm_inputs(
            payload,
            search_run_id
        )

    print("[Job Parser] Search:", len(search_results))
    print("[Job Parser] Input:", len(payload))

    # LLM 분석
    try:

        result = generate_structured(
            system_prompt=system_prompt,
            user_prompt=json.dumps(
                payload,
                ensure_ascii=False
            ),
            response_schema=JobExtractionResult
        )

    except Exception as error:

        if tracking:

            for item in selected:

                update_processing_status(
                    job_id=create_job_id(item["url"]),
                    search_run_id=search_run_id,
                    processing_status="error",
                    reason=type(error).__name__,
                )

        raise

    print(
        "[Job Parser] LLM Extracted:",
        len(result.jobs)
    )

    jobs = {}
    rejection_reasons = {}
    invalidated = set()

    for item in result.jobs:

        index = item.source_index

        if not 0 <= index < len(selected):

            print(
                "[Job Parser] Invalid source index:",
                index
            )

            continue

        source_url = selected[index].get("url", "")

        job_id = create_job_id(source_url)

        # 모집 종료 공고 제외
        if item.status == "closed":

            rejection_reasons[job_id] = "job_closed"
            invalidated.add(job_id)

            continue

        # 마감일 검증
        deadline = item.deadline

        if deadline:

            try:

                if date.fromisoformat(deadline) < date.today():

                    rejection_reasons[job_id] = (
                        "deadline_expired"
                    )

                    invalidated.add(job_id)

                    continue

            except ValueError:

                deadline = None

        # URL 검증
        parsed_url = urlparse(source_url)

        if (
            parsed_url.scheme not in ("http", "https")
            or not parsed_url.netloc
        ):

            rejection_reasons[job_id] = "invalid_url"

            continue

        # 유효 채용공고 생성
        jobs[job_id] = Job(
            id=job_id,
            company=item.company,
            title=item.title,
            region=item.region,
            min_experience=item.min_experience,
            employment_type=item.employment_type,
            skills=item.skills,
            keywords=item.keywords,
            description=item.description,
            source_url=source_url,
            source=parsed_url.netloc,
            deadline=deadline,
            status=(
                item.status
                if item.status in ("open", "unknown")
                else "unknown"
            ),
            collected_at=datetime.now(
                timezone.utc
            ).isoformat(),
            is_mock=False
        )

    # 상충하는 추출 결과는 보수적으로 제외
    for job_id in invalidated:
        jobs.pop(job_id, None)

    # 추출 성공 데이터 저장
    if tracking:

        for job in jobs.values():

            saved = save_extracted_job(
                job,
                search_run_id
            )

            if not saved:

                raise RuntimeError(
                    f"Failed to save extracted job: {job.id}"
                )

    # 추출되지 않은 입력 데이터 처리
    rejected = 0

    for item in selected:

        job_id = create_job_id(item["url"])

        if job_id in jobs:
            continue

        reason = rejection_reasons.get(
            job_id,
            "not_returned_by_llm"
        )

        if tracking:

            update_processing_status(
                job_id=job_id,
                search_run_id=search_run_id,
                processing_status="rejected",
                reason=reason,
                invalidate=job_id in invalidated,
            )

        rejected += 1

    print(
        "[Job Parser] Valid Extracted:",
        len(jobs)
    )

    print(
        "[Job Parser] Rejected:",
        rejected
    )

    print(
        "[Job Parser] Not Selected:",
        len(search_results) - len(selected)
    )

    return list(jobs.values())
