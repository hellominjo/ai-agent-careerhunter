import traceback

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from schemas.profile import CareerProfile

from fastapi import HTTPException

from agents.job_hunter import get_jobs, get_job, collect_jobs
from agents.job_matcher import match_jobs
from schemas.job import Job, JobMatchResponse

from fastapi import Depends

from auth.dependencies import get_current_user

from db.profile import (
    save_profile as db_save_profile,
    get_profile as db_get_profile,
    has_profile as db_has_profile
)

from agents.apply_coach import (
    review_cover_letter,
    refine_cover_letter
)

from schemas.coaching import (
    CoachingRequest,
    CoachingReview,
    CoachingRefineResponse
)

from contextlib import asynccontextmanager
from mcp_server import mcp

# MCP Session Manager
@asynccontextmanager
async def lifespan(app: FastAPI):
    async with mcp.session_manager.run():
        yield


app = FastAPI(
    title="Career Hunter API",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
        allow_origins=[
        "http://localhost:3000",
        "https://ai-careerhunter.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 서비스 체크
@app.get("/health")
def health():
    return {"status": "ok"}


# 회원 프로필 생성
@app.post("/api/profile")
def create_profile(
    profile: CareerProfile,
    user_id: str = Depends(get_current_user)
):

    saved_profile = db_save_profile(
        user_id,
        profile
    )

    print(f"[Profile DB] Saved: {user_id}")

    return {
        "status": "success",
        "profile": saved_profile
    }

# 채용정보 조회
@app.get("/api/jobs", response_model=list[Job])
def list_jobs():
    return get_jobs()


@app.post(
    "/api/jobs/match",
    response_model=JobMatchResponse
)
def job_matching(profile: CareerProfile):
    return match_jobs(profile)


@app.get("/api/jobs/{job_id}", response_model=Job)
def job_detail(job_id: str):

    job = get_job(job_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Job not found"
        )

    return job

# 자기소개서 평가
@app.post(
    "/api/coaching/review",
    response_model=CoachingReview
)
def coaching_review(
    request: CoachingRequest
):

    try:

        return review_cover_letter(request)

    except LookupError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error)
        ) from error

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail="AI coaching request failed."
        ) from error


# 자기소개서 개선
@app.post(
    "/api/coaching/refine",
    response_model=CoachingRefineResponse
)
def coaching_refine(
    request: CoachingRequest
):

    try:

        return refine_cover_letter(request)

    except LookupError as error:

        raise HTTPException(
            status_code=404,
            detail=str(error)
        ) from error

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail="AI refinement request failed."
        ) from error

@app.post(
    "/api/jobs/search",
    response_model=list[Job]
)

def job_search(profile: CareerProfile):

    try:

        return collect_jobs(profile)

    except Exception as error:

        print("=" * 60)
        print("[Job Search Error]")
        print(f"Type: {type(error).__name__}")
        print(f"Message: {str(error)}")

        traceback.print_exc()

        print("=" * 60)

        raise HTTPException(
            status_code=502,
            detail="Job search failed."
        ) from error

# 로그인 사용자 확인 API
@app.get("/api/auth/me")
def auth_me(
    user_id: str = Depends(get_current_user)
):

    return {
        "user_id": user_id,
        "has_profile": db_has_profile(user_id)
    }


# 프로필 조회 API
@app.get("/api/profile")
def get_profile(
    user_id: str = Depends(get_current_user)
):

    profile = db_get_profile(user_id)

    if profile is None:

        raise HTTPException(
            status_code=404,
            detail="Profile not found."
        )

    return profile

# MCP Streamable HTTP Endpoint
app.mount("/mcp", mcp.streamable_http_app())