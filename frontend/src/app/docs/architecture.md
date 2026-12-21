# ARCHITECTURE

> 버전 0.1 · 2026.12

이 문서는 Career Hunter MVP의 시스템 구조, 에이전트 역할, API, 데이터 모델, 보안 기준을 정리하였습니다. 기술 스택과 엔드포인트는 서비스는 블루프린트에 적힌 구성을 따르며 개발 과정에서 일부 수정될 수 있습니다.

관련 문서 : [PRD](./prd) · [Validation](./validation)

---

## 1. 설계 원칙

1. **근거 없는 출력은 내보내지 않는다.** 매칭 근거와 코칭 문장은 공고 원문 또는 사용자 입력에 연결되어야 한다.
2. **점수는 판단 보조다.** 적합도는 합격 확률이 아니며, API 응답에도 그 사실을 담는다.
3. **허용된 출처만 쓴다.** 공고 수집 출처는 설정으로 관리하고, 이용 조건이 확인된 곳만 켠다.
4. **개인정보는 적게, 짧게 보관한다.** 자소서 원문은 기본적으로 저장하지 않는다.
5. **서비스는 클라우드에 운영한다.** 서버리스와 사용량 기반 서비스 위주로 구성한다.

## 2. 시스템 구성

```mermaid
flowchart TB
  U[사용자 브라우저] --> FE[Next.js · Vercel]
  FE -->|REST API| BE[FastAPI · Cloud Run]

  subgraph Agents[FastAPI 내부 에이전트]
    JH[Job Hunter]
    JM[Job Matcher]
    CA[Company Analyst]
    AC[Apply Coach]
  end
  BE --> Agents

  JH --> SA[Search API · 허용된 공고 출처]
  JM --> LLM[LLM API]
  CA --> LLM
  AC --> LLM
  CA --> SA

  BE --> DB[(Supabase DB)]
  BE --> AUTH[Supabase Auth]

  CS[Cloud Scheduler] -->|OIDC 인증 호출| INT[/internal/jobs/daily/]
  INT --> JH
  INT --> JM
  INT --> MAIL[Email 발송 서비스]
```

| 구성 | 기술 | 역할 |
|---|---|---|
| **Frontend** | Next.js · Vercel | 시작 화면, Career Profile, 채용 브리핑, 직무 분석, 코칭, 알림 신청 |
| **Backend** | FastAPI · Cloud Run | 공개 API, 내부 API, 에이전트 실행 |
| **AI** | LLM API | 매칭 근거, 직무 분석, 코칭 (모델 `[미정]`) |
| **Search** | Search API | 허용된 출처의 공고 검색 (출처 `[미정]`) |
| **DB/Storage** | Supabase DB · Auth | 프로필, 공고, 매칭, 코칭, 구독, 발송 이력, 로그인 |
| **Schedule** | Cloud Scheduler | 매일 수집과 알림 실행 |
| **E-mail** | Email 발송 서비스 | 신규 공고 알림 (서비스 `[미정]`) |

## 3. Agent 역할

| 에이전트 | 입력 | 출력 | 지켜야 할 규칙 |
|---|---|---|---|
| **Job Hunter** | 직무명 목록, 지역, 경력, 고용 형태 | 정규화된 공고 목록 | 허용된 출처만 호출, 중복 제거, 원문 링크·출처·수집 시각 저장 |
| **Job Matcher** | 프로필, 공고 | 예시 적합도(0~100), 맞는 점·보완·미확인 | "맞는 점"은 프로필 근거가 있어야 함, 공고에 없는 정보는 "미확인" |
| **Company Analyst** | 공고, 기업 공식 출처 | 요구 역량 표, 지원 전략 | 공식 출처만 사용하고 링크 첨부, 근거 없으면 "확인 필요" |
| **Apply Coach** | 공고, 프로필, 자소서 초안 | 경험 확인 질문, 4항목 피드백, 개선 문장 | 사용자가 입력한 사실만 사용, 정보가 부족하면 되물음 |

### 3.1 LLM 출력 검증

LLM 응답은 그대로 쓰지 않고 서버에서 한 번 더 확인

1. **형식 검증 :** 정해진 JSON 스키마에 맞지 않으면 1회 재시도하고, 또 실패하면 해당 항목을 비운 상태로 반환한다.
2. **근거 검증 :** "맞는 점"과 개선 문장에 쓰인 근거 문구가 입력(공고 원문, 프로필, 초안)에 실제로 있는지 확인하고, 실제 존재하지 않으면 제외한다.
3. **금지 표현 검사:** "합격", "확실히 붙는" 같은 확률 표현이 있으면 결과를 바꾸거나 삭제한다.

## 4. 주요 흐름

### 4.1 맞춤 검색과 채용 브리핑

```mermaid
sequenceDiagram
  participant U as 사용자
  participant FE as Next.js
  participant BE as FastAPI
  participant JH as Job Hunter
  participant JM as Job Matcher
  participant DB as Supabase

  U->>FE: 조건 입력 후 맞춤 채용 찾기
  FE->>BE: POST /api/jobs/search
  BE->>JH: 직무명 묶음 검색
  JH-->>BE: 공고 목록 (중복 제거, 조건 필터)
  BE->>DB: jobs upsert
  FE->>BE: POST /api/jobs/match
  BE->>JM: 프로필 × 공고 매칭
  JM-->>BE: 점수, 맞는 점, 보완, 미확인
  BE->>BE: 근거 검증
  BE->>DB: job_matches 저장
  BE-->>FE: 상위 3건
  FE-->>U: 채용 브리핑
```

### 4.2 자소서 코칭

```mermaid
sequenceDiagram
  participant U as 사용자
  participant FE as Next.js
  participant BE as FastAPI
  participant AC as Apply Coach
  participant DB as Supabase

  U->>FE: 공고 선택 후 자소서 코칭
  FE->>BE: POST /api/coaching/review (질문 요청)
  BE->>AC: 경험 확인 질문 생성
  AC-->>FE: 질문 2~3개
  U->>FE: 초안 입력 후 코칭 받기
  FE->>BE: POST /api/coaching/review (초안 포함)
  BE->>AC: 4항목 피드백, 개선 문장
  AC-->>BE: 결과
  BE->>BE: 입력 사실만 썼는지 검증
  BE->>DB: coaching_reports 저장 (원문 제외)
  BE-->>FE: 피드백
```

### 4.3 매일 수집과 알림

```mermaid
sequenceDiagram
  participant CS as Cloud Scheduler
  participant BE as FastAPI /internal
  participant JH as Job Hunter
  participant JM as Job Matcher
  participant DB as Supabase
  participant M as Email

  CS->>BE: POST /internal/jobs/daily (OIDC 토큰)
  BE->>BE: 토큰 검증, 실행 잠금 확인
  BE->>JH: 공고 수집
  JH-->>BE: 신규 공고
  BE->>DB: 중복 제거 후 저장
  loop 수신 동의한 구독자
    BE->>JM: 조건 필터와 매칭
    BE->>DB: 이미 보낸 공고 제외
    alt 새 공고 있음
      BE->>M: 알림 메일 발송
      BE->>DB: notifications 기록
    end
  end
```

파이프라인: `Cloud Scheduler → 인증된 내부 API → 공고 수집 → 중복 제거 → 조건 필터 → LLM 매칭 → 이메일 발송`

## 5. API

### 5.1 엔드포인트

| Method | Endpoint | 역할 | 인증 | Table |
|---|---|---|---|---|
| POST | `/api/jobs/search` | 공고 탐색 | 선택 (비로그인 1회 허용) | jobs |
| POST | `/api/jobs/match` | 프로필 매칭 | 선택 | profiles, job_matches |
| POST | `/api/coaching/review` | 자소서 코칭 | 필수 | coaching_reports |
| POST | `/api/subscriptions` | 알림 동의 | 필수 | subscriptions |
| POST | `/internal/jobs/daily` | 정기 수집 및 발송 | OIDC (Scheduler 전용) | notifications |

프로필 조회·수정·삭제, 구독 해지 엔드포인트는 위 목록에 더해 필요합니다. 경로는 `[미정]`입니다.

### 5.2 요청·응답 예시 (초안)

**`POST /api/jobs/match`**

```json
// request
{
  "profile": {
    "employment_type": "경력직",
    "roles": ["AI Consultant", "AI PM", "AX 전략"],
    "career_range": "12년 이상",
    "regions": ["서울"],
    "skills": "선택 입력"
  },
  "job_ids": ["job_123", "job_456"]
}
```

```json
// response
{
  "matches": [
    {
      "job_id": "job_123",
      "score": 92,
      "score_note": "적합도는 합격 확률이 아닙니다.",
      "fits": [{ "text": "AI 서비스 기획과 PoC 경험", "evidence": "profile.skills" }],
      "gaps": ["B2B SaaS 도메인 경험"],
      "unknowns": ["연봉 범위 비공개"],
      "source_url": "https://..."
    }
  ]
}
```

**`POST /api/coaching/review`**

```json
// request
{ "job_id": "job_123", "draft": "사용자가 입력한 초안", "store_draft": false }
```

```json
// response
{
  "questions": ["업무 프로세스 분석에서 내가 직접 결정한 일은 무엇이었나요?"],
  "feedback": [
    { "item": "성과 수치", "status": "보완", "message": "기간, 규모, 개선 폭 같은 숫자를 하나 넣어 보세요." },
    { "item": "내 역할", "status": "충족", "message": "직접 맡은 일이 드러납니다." },
    { "item": "추상적인 표현", "status": "보완", "message": "'다양한' 대신 실제로 한 일을 적어 보세요." },
    { "item": "지원 동기", "status": "보완", "message": "왜 이 직무인지 한 문장으로 이어 보세요." }
  ],
  "rewrite": null,
  "rewrite_note": "역할과 수치 정보가 부족해 문장을 만들지 않았습니다."
}
```

### 5.3 오류와 한도

| 상황 | 처리 |
|---|---|
| **검색 출처 응답 지연** | 받은 결과만으로 응답하고, 누락된 출처를 함께 알림 |
| **LLM 형식 오류** | 1회 재시도 후 해당 항목 비움 |
| **사용자별 호출 한도 초과** | 429와 다음 사용 가능 시각 반환 (한도 `[미정]`) |
| **비로그인 반복 검색** | 1회 이후 로그인 안내 |

## 6. 데이터 모델

| 테이블 | 주요 컬럼 | 비고 |
|---|---|---|
| `profiles` | id, user_id, employment_type, roles[], career_range, regions[], skills, salary, created_at, updated_at | 사용자당 1개, 삭제 시 하위 데이터 함께 삭제 |
| `jobs` | id, source, source_job_id, company, title, location, career_min, employment_type, deadline, url, raw_text, collected_at, dedup_key | `dedup_key` 고유 인덱스 |
| `job_matches` | id, profile_id, job_id, score, fits(jsonb), gaps(jsonb), unknowns(jsonb), model, created_at | 같은 프로필·공고 조합은 최신 1건 |
| `coaching_reports` | id, profile_id, job_id, questions(jsonb), feedback(jsonb), draft_stored, draft_text(nullable), rating, created_at | `draft_text`는 사용자가 저장을 고를 때만 |
| `subscriptions` | id, user_id, email, frequency, consented_at, unsubscribed_at, unsubscribe_token | 동의 시각 필수 |
| `notifications` | id, subscription_id, job_id, run_id, sent_at, status | (subscription_id, job_id) 고유: 같은 공고 재발송 방지 |
| `pipeline_runs` | id, started_at, finished_at, status, jobs_collected, mails_sent, error | 실행 잠금과 이력 |

## 7. 보안과 개인정보

| 항목 | 기준 |
|---|---|
| **내부 API 인증** | Cloud Scheduler가 보낸 OIDC 토큰의 발급자, 대상, 서비스 계정을 검증 |
| **중복 실행 방지** | `pipeline_runs`에 실행 잠금, 진행 중이면 새 실행 거부 |
| **발송 이력** | `notifications`에 모든 발송 결과 기록, 같은 공고 재발송 차단 |
| **접근 제어** | Supabase Row Level Security로 본인 데이터만 조회·수정 |
| **원문 저장** | 자소서 원문은 기본 미저장, 저장은 사용자 선택 |
| **삭제** | 프로필 삭제 시 매칭·코칭·구독 데이터 함께 삭제 |
| **수신 동의** | 동의 시각 저장, 모든 메일에 해지 링크 |
| **비밀 관리** | API 키는 Cloud Run과 Vercel의 비밀 설정에만 보관 |
| **LLM 전송** | 이메일 등 식별 정보는 LLM에 보내지 않음 |

## 8. 운영 방안

- 같은 프로필·공고 조합의 매칭 결과는 캐시해 다시 호출하지 않는다.
- 사용자별 하루 코칭 횟수를 제한한다.
- 매일 파이프라인은 새 공고에만 매칭을 돌린다.

## 9. 배포와 환경

| 구분 | 내용 |
|---|---|
| **개발 환경** | local, production (staging은 MVP 이후) |
| **Frontend** | Vercel, main 브랜치 병합 시 자동 배포 |
| **Backend** | Cloud Run, 컨테이너 이미지 배포 |
| **Schedule** | Cloud Scheduler, 매일 오전 실행 (시간 확정필요) |
| **Logs** | Cloud Run 로그, `pipeline_runs` 테이블 |

## 10. 논의 및 결정사항

| 결정 | 선택지 | 판단 기준 |
|---|---|---|
| **공고 출처** | 공개 API, 제휴, 수동 수집 | 이용 약관, 상업적 이용 가능 여부, 비용 |
| **직무명** | 사전 기반, LLM 확장 | 정확도와 비용 |
| **LLM 모델** | 상용 API 중 선택 | 한국어 품질, 비용, JSON 출력 안정성 |
| **이메일 서비스** | 트랜잭션 메일 서비스 중 선택 | 월 발송량, 도메인 인증 지원 |
