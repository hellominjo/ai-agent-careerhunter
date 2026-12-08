
# Career Hunter | AI Agent

> 당신에게 맞는 기회, 먼저 찾아드립니다.

사용자의 경력, 보유 역량, 희망 직무를 분석하여 적합한 채용공고를 추천하고, 이직 및 취업 준비를 지원하는 AI 헤드헌터 서비스

## Core Features

- **Career Profile** — 희망 직무, 경력, 역량 및 근무 조건 등록
- **Job Hunter** — 채용공고 탐색 및 수집
- **Job Matcher** — AI 기반 직무 적합도 분석 및 추천
- **Job Briefing** — 맞춤형 채용 브리핑 및 추천 이유 제공
- **Job Analysis** — 직무 요구사항, 보유 역량 및 보완점 분석
- **Apply Coach** — 자기소개서 평가, 피드백 및 개선 지원

## Tech Stack

| Category | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, CSS |
| Backend | Python, FastAPI, Pydantic |
| AI / LLM | BAZE Gateway, GPT-6.1-sol |
| AI Agent | Prompt Engineering, Structured Output |
| Database | JSON, Supabase |
| Scheduler | Google Cloud Scheduler |
| Infrastructure | Google Cloud Run, Vercel |

## Architecture

Frontend (Next.js)
→ Backend (FastAPI)
→ AI Agents
→ BAZE Gateway / LLM

## Getting Started

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:3000
- API Docs: http://localhost:8000/docs

## Roadmap

- [x] Career Profile
- [x] Job Hunter & Job Briefing
- [x] BAZE Multi LLM Gateway 
- [x] AI Job Matching
- [ ] AI Apply Coach
- [ ] Real-time Job Search
- [ ] Personalized Job Notifications
- [ ] Cloud Deployment

## Disclaimer

본 서비스는 AI Agent의 기술 및 서비스 활용 가능성을 검증하기 위한 PoC 프로젝트입니다.

현재 채용공고는 Mock 데이터를 기반으로 제공되며, AI가 분석한 직무 적합도는 실제 채용 결과나 합격 가능성을 보장하지 않습니다.
