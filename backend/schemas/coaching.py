from pydantic import BaseModel, Field

from schemas.profile import CareerProfile


class CoachingRequest(BaseModel):

    job_id: str

    profile: CareerProfile

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    cover_letter: str = Field(
        min_length=1,
        max_length=10000
    )

    max_length: int = Field(
        default=1000,
        ge=100,
        le=5000
    )

    additional_experience: str = Field(
        default="",
        max_length=5000
    )


class CoachingScores(BaseModel):

    job_relevance: int = Field(ge=0, le=100)

    specificity: int = Field(ge=0, le=100)

    company_fit: int = Field(ge=0, le=100)

    communication: int = Field(ge=0, le=100)


class CoachingReview(BaseModel):

    scores: CoachingScores

    summary: str

    strengths: list[str]

    improvements: list[str]

    coaching_question: str


class CoachingRevision(BaseModel):

    revised_text: str

    changes: list[str]


class CoachingRefineResponse(BaseModel):

    revised_text: str

    changes: list[str]

    character_count: int

    max_length: int

    within_limit: bool