import sys
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from services.search import search_web

queries = [
    "AI Consultant 채용",
    "AI 서비스 기획 채용",
    "AX 전략 채용",
]

for query in queries:

    print("\n" + "=" * 60)
    print(f"검색어: {query}")

    results = search_web(query)

    print(f"검색 결과: {len(results)}개")

for item in results:

    print("-" * 50)
    print("Title:", item.get("title"))
    print("URL:", item.get("url"))
    print("Score:", item.get("score"))
    print("Content:", item.get("content", "")[:200])