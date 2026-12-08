
import os
import json
import tempfile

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


def load_jobs(path: Path) -> list[Job]:

    if not path.exists():
        return []

    with path.open("r", encoding="utf-8") as file:

        data = json.load(file)

    return [
        Job.model_validate(item)
        for item in data
    ]


def save_jobs(jobs: list[Job]):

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
            job.model_dump()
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


def collect_jobs(
    profile: CareerProfile
) -> list[Job]:

    print("[Job Hunter] Searching jobs...")

    search_results = search_jobs(profile)

    print(
        f"[Job Hunter] Search results: "
        f"{len(search_results)}"
    )

    jobs = parse_jobs(search_results)

    print(
        f"[Job Hunter] Extracted jobs: "
        f"{len(jobs)}"
    )

    save_jobs(jobs)

    return jobs


def get_jobs(
    profile: CareerProfile | None = None
) -> list[Job]:

    source = os.getenv(
        "JOB_SOURCE",
        "mock"
    ).lower()

    if source == "search":

        if profile is not None:
            return collect_jobs(profile)

        return load_jobs(REAL_FILE)

    return load_jobs(MOCK_FILE)


def get_job(job_id: str) -> Job | None:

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
