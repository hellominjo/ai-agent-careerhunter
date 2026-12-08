
import os
import re
import httpx

from urllib.parse import urlparse

from pathlib import Path
from dotenv import load_dotenv

from schemas.profile import CareerProfile


load_dotenv(
    Path(__file__).resolve().parents[1] / ".env"
)

SEARCH_URL = "https://api.tavily.com/search"

JOB_DOMAINS = [
    "wanted.co.kr",
    "saramin.co.kr",
    "jobkorea.co.kr",
    "career.rememberapp.co.kr",
    "ninehire.site",
    "recruiter.co.kr",    
    "career.greetinghr.com",
    "rocketpunch.com",
    "jobplanet.co.kr",
    "rallit.com"
]


def build_queries(
    profile: CareerProfile
) -> list[str]:

    roles = re.split(
        r"[,;/\n]+",
        profile.target_role
    )

    roles = [
        role.strip()
        for role in roles
        if role.strip()
    ]

    return [
        f"{role} 채용공고"
        for role in roles[:3]
    ]


def search_web(query: str) -> list[dict]:

    api_key = os.environ["TAVILY_API_KEY"]

    payload = {
        "query": query,
        "search_depth": os.getenv(
            "TAVILY_SEARCH_DEPTH",
            "basic"
        ),
        "max_results": int(
            os.getenv("TAVILY_MAX_RESULTS", "10")
        ),
        "include_answer": False,
        "include_raw_content": True,
        # "include_domains": JOB_DOMAINS,
    }

    response = httpx.post(
        SEARCH_URL,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        json=payload,
        timeout=60.0
    )

    response.raise_for_status()

    return response.json().get("results", [])


def search_jobs(
    profile: CareerProfile
) -> list[dict]:

    results = {}

    for query in build_queries(profile):

        print(f"[Job Search] {query}")

        items = search_web(query)

        print(f"[Job Search] Returned results: {len(items)}")

        for rank, item in enumerate(items, start=1):

            url = item.get("url")

            if url and url not in results:

                # 검색 결과 수집 출처
                source = urlparse(url).netloc
                source = source.removeprefix("www.")

                results[url] = {
                    **item,

                    # 수집 출처
                    "source": source,

                    # 검색 키워드
                    "search_query": query,

                    # 전체 검색 순위
                    "search_rank": len(results) + 1,

                    # 쿼리별 검색 순위
                    "query_rank": rank,
                }

    print(
        f"[Job Search] Unique results: "
        f"{len(results)}"
    )

    return list(results.values())