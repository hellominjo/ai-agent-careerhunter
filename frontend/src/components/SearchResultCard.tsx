import {
  Building2,
  ExternalLink,
  Search,
} from "lucide-react";

import type { SearchResult } from "@/types/career";

interface Props {
  result: SearchResult;
}

const statusLabels: Record<string, string> = {
  searched: "분석 대상 제외",
  input: "추출 대상",
  extracted: "공고 추출 완료",
  rejected: "공고 미추출",
  error: "처리 실패",
};


// 채용공고 수집 출처 확인
function getSourceName(url: string) {
  try {
    const domain = new URL(url).hostname
      .replace(/^www\./, "");

    const sources: Record<string, string> = {
      "saramin.co.kr": "사람인",
      "jobkorea.co.kr": "잡코리아",
      "wanted.co.kr": "원티드",
      "indeed.com": "Indeed",
      "linkedin.com": "LinkedIn",
      "rememberapp.co.kr": "리멤버",
      "ninehire.site": "기업 채용 홈페이지",
      "recruiter.co.kr": "기업 채용 홈페이지",
      "lab.incruit.com": "인크루트",
      "peoplenjob.com": "피플앤잡",
      "insightbay.co.kr": "인사이트베이",
      "bzpp.co.kr": "비즈니스피플"
    };

    for (const [key, name] of Object.entries(sources)) {
      if (
        domain === key ||
        domain.endsWith(`.${key}`)
      ) {
        return name;
      }
    }

    return domain;

  } catch {
    return "채용정보";
  }
}

// 제목 끝에 중복된 수집 출처 및 부가 문구 제거
function cleanTitle(title: string, source: string) {
  if (!source) return title.trim();

  const escapedSource = source.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const pattern = new RegExp(
    `(?:\\s*[|｜\\-–—·]\\s*|\\s+)` +
    `${escapedSource}` +
    `(?:\\s*(?:채용공고|채용정보|채용|Jobs|Careers))?\\s*$`,
    "i"
  );

  return title.replace(pattern, "").trim();
}


export default function SearchResultCard({
  result,
}: Props) {

  const sourceName = getSourceName(result.url);

  // 수집 출처가 중복된 제목 정리
  const displayTitle = cleanTitle(
    result.title,
    sourceName
  );

  return (
    <article className="search-result-card">

      {/* 채용공고 아이콘 */}
      <div className="search-result-icon">
        <Building2 size={22} />
      </div>

      <div className="search-result-body">

        {/* 수집 출처 및 검색 키워드*/}
        <span className="search-result-source">
          {sourceName}  
          {result.search_query && ( <span className="search-result-query">{result.search_query}</span>)}
        </span>

        {/* 채용공고 제목 */}
        <h3>{displayTitle}</h3>

        {/* 채용공고 상세 링크 */}
        {result.url && (
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="job-detail-link"
          >
            채용공고 상세 보기
            <ExternalLink size={12} />
          </a>
        )}

      </div>

    </article>
  );
}