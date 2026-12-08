from pydantic import BaseModel, Field

class Job(BaseModel):

    id: str

    company: str
    title: str
    region: str

    min_experience: int | None = None

    employment_type: str

    skills: list[str]
    keywords: list[str]

    description: str

    source_url: str | None = None

    is_mock: bool = True

    # 실제 채용공고 추가 필드
    source: str = "mock"

    deadline: str | None = None

    collected_at: str | None = None

    status: str = "unknown"



class SearchResult(BaseModel):

    title: str
    url: str
    content: str = ""

    # 검색 정보
    source: str = ""
    search_query: str = ""
    search_rank: int = 0
    query_rank: int = 0

    # 분석 상태 정보
    processing_status: str = "searched"
    processing_reason: str | None = None
    is_llm_input: bool = False



class JobMatch(Job):
    match_score: int = Field(ge=0, le=100)
    reason: str
    strengths: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    unknown_requirements: list[str] = Field(
        default_factory=list
    )


class JobMatchResponse(BaseModel):

    searched_jobs: int = 0
    total_jobs: int
    matched_jobs: int
    recommended_jobs: int
    ai_summary: str

    # 전체 검색 결과
    search_results: list[SearchResult] = Field(
        default_factory=list
    )

    # 전체 AI 분석 결과
    analyzed_list: list[JobMatch] = Field(
        default_factory=list
    )

    # 맞춤 공고
    matched_list: list[JobMatch] = Field(
        default_factory=list
    )

    # 우선 추천 공고
    jobs: list[JobMatch]

    is_mock: bool = False


class AIJobEvaluation(BaseModel):

    job_id: str

    role_score: int = Field(ge=0, le=30)
    skill_score: int = Field(ge=0, le=25)
    experience_score: int = Field(ge=0, le=20)
    region_score: int = Field(ge=0, le=15)
    employment_score: int = Field(ge=0, le=10)

    reason: str

    strengths: list[str]
    gaps: list[str]
    unknown_requirements: list[str]


class AIJobMatchingResult(BaseModel):

    summary: str
    evaluations: list[AIJobEvaluation]

class ExtractedJob(BaseModel):

    source_index: int

    company: str
    title: str

    region: str = "미확인"

    min_experience: int | None = None

    employment_type: str = "미확인"

    skills: list[str]

    keywords: list[str]

    description: str

    deadline: str | None = None

    status: str = "unknown"


class JobExtractionResult(BaseModel):
    jobs: list[ExtractedJob]
