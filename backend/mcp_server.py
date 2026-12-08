import traceback

from mcp.server.fastmcp import FastMCP
from mcp.server.transport_security import TransportSecuritySettings

from schemas.profile import CareerProfile
from schemas.coaching import CoachingRequest

from agents.job_matcher import match_jobs as run_match_jobs

from agents.apply_coach import (
    review_cover_letter as run_review,
    refine_cover_letter as run_refine,
)

mcp = FastMCP(
    "CareerHunter",
    stateless_http=True,
    json_response=True,
    streamable_http_path="/",
    transport_security=TransportSecuritySettings(
        enable_dns_rebinding_protection=True,
        allowed_hosts=[
            "localhost:*",
            "127.0.0.1:*",
            "careerhunter-api-p6xdba2jiq-du.a.run.app",
            "careerhunter-api-p6xdba2jiq-du.a.run.app:*",
        ],
        allowed_origins=[
            "http://localhost:*",
            "http://127.0.0.1:*",
            "https://careerhunter-api-p6xdba2jiq-du.a.run.app",
        ],
    ),
)


@mcp.tool()
def health_check() -> dict:
    """CareerHunter MCP 서버의 연결 상태를 확인합니다."""

    return {
        "service": "CareerHunter",
        "version": "0.1.0-beta",
        "status": "healthy",
    }


# AI Hunter & Matcher
@mcp.tool()
def match_jobs(profile: CareerProfile) -> dict:
    """
    사용자의 경력과 희망 직무를 기반으로
    채용공고를 탐색하고 직무 적합도를 분석합니다.
    """

    try:
        result = run_match_jobs(profile)

        return result.model_dump(mode="json")

    except Exception as error:
        print("=" * 60)
        print("[MCP Match Jobs Error]")
        print(f"Type: {type(error).__name__}")
        print(f"Message: {str(error)}")

        traceback.print_exc()

        print("=" * 60)

        raise

# AI Coaching Agent - 자기소개서 평가
@mcp.tool()
def review_cover_letter(request: CoachingRequest) -> dict:
    """
    지원할 채용공고와 사용자의 경력 정보를 기반으로
    자기소개서를 평가하고 개선 방향을 제안합니다.
    """

    result = run_review(request)

    return result.model_dump(mode="json")


# AI Coach — 자기소개서 개선
@mcp.tool()
def refine_cover_letter(request: CoachingRequest) -> dict:
    """
    채용공고의 요구 역량과 사용자의 실제 경험을 기반으로
    자기소개서를 개선합니다.
    """

    result = run_refine(request)

    return result.model_dump(mode="json")