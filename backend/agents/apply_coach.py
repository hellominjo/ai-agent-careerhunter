import json

from pathlib import Path

from agents.job_hunter import get_job

from services.llm import generate_structured

from schemas.coaching import (
    CoachingRequest,
    CoachingReview,
    CoachingRevision,
    CoachingRefineResponse
)


PROMPT_DIR = (
    Path(__file__).resolve().parents[1]
    / "prompts"
)


def load_prompt() -> str:

    return (
        PROMPT_DIR / "apply_coaching.md"
    ).read_text(encoding="utf-8")


def build_payload(
    request: CoachingRequest
) -> dict:

    job = get_job(request.job_id)

    if job is None:
        raise LookupError("Job not found")

    return {
        "profile": request.profile.model_dump(),
        "job": job.model_dump(),
        "question": request.question,
        "cover_letter": request.cover_letter,
        "max_length": request.max_length,
        "additional_experience": (
            request.additional_experience
        )
    }


# 자기소개서 평가
def review_cover_letter(
    request: CoachingRequest
) -> CoachingReview:

    system_prompt = load_prompt()

    payload = build_payload(request)

    payload["task"] = (
        "자기소개서를 평가하고 강점, 보완점, "
        "추가 코칭 질문을 작성하세요."
    )

    return generate_structured(
        system_prompt=system_prompt,
        user_prompt=json.dumps(
            payload,
            ensure_ascii=False
        ),
        response_schema=CoachingReview
    )


# 자기소개서 개선
def refine_cover_letter(
    request: CoachingRequest
) -> CoachingRefineResponse:

    system_prompt = load_prompt()

    payload = build_payload(request)

    payload["task"] = (
        "사용자의 기존 자기소개서와 추가 경험을 "
        "기반으로 자기소개서를 개선하세요. "
        "지정된 글자 수 제한을 준수하세요."
    )

    result = generate_structured(
        system_prompt=system_prompt,
        user_prompt=json.dumps(
            payload,
            ensure_ascii=False
        ),
        response_schema=CoachingRevision
    )

    revised_text = result.revised_text.strip()

    character_count = len(revised_text)

    return CoachingRefineResponse(
        revised_text=revised_text,
        changes=result.changes,
        character_count=character_count,
        max_length=request.max_length,
        within_limit=(
            character_count <= request.max_length
        )
    )