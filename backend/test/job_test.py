import sys
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from datetime import datetime, timezone
from uuid import uuid4

from schemas.job import Job

from db.job import (
    save_jobs,
    get_jobs,
    get_job,
    update_job_status,
    delete_job,
    count_jobs
)


def test_job():

    print("=" * 50)
    print("Career Hunter - Job DB Test")
    print("=" * 50)

    test_id = f"test-{uuid4().hex}"

    job = Job(
        id=test_id,
        company="Career Hunter Test",
        title="AI Product Manager",
        region="서울",
        min_experience=5,
        employment_type="정규직",
        skills=[
            "Python",
            "AI",
            "Product Management"
        ],
        keywords=[
            "AI",
            "AX",
            "PM"
        ],
        description="DB 연동 테스트용 채용공고",
        source_url=f"https://example.com/jobs/{test_id}",
        source="test",
        deadline=None,
        status="open",
        is_mock=True,
        collected_at=datetime.now(
            timezone.utc
        ).isoformat()
    )

    try:

        # 1. 등록
        saved = save_jobs([job])
        assert saved == 1
        print(f"[OK] Insert: {saved} records")

        # 2. 목록 조회
        jobs = get_jobs(limit=10)
        print(f"[OK] Select: {len(jobs)} records")

        # 3. 상세 조회
        result = get_job(test_id)

        assert result is not None
        assert result.title == job.title

        print(f"[OK] Detail: {result.title}")

        # 4. 중복 등록 및 갱신
        updated_job = job.model_copy(
            update={
                "title": "Senior AI Product Manager"
            }
        )

        save_jobs([updated_job])

        result = get_job(test_id)

        assert result is not None
        assert result.title == updated_job.title

        print(f"[OK] Upsert: {result.title}")

        # 5. 상태 변경
        assert update_job_status(
            test_id, "closed"
        )

        result = get_job(test_id)

        assert result is not None
        assert result.status == "closed"

        print(f"[OK] Update: {result.status}")

        # 6. 데이터 개수
        print(f"[OK] Count: {count_jobs()} records")

    finally:

        # 테스트 데이터 정리
        delete_job(test_id)

        assert get_job(test_id) is None

        print("[OK] Delete: Test data removed")

    print("=" * 50)
    print("Job DB Test Success!")
    print("=" * 50)


if __name__ == "__main__":

    test_job()
