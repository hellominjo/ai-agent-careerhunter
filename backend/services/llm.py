import os
import json

from pathlib import Path
from functools import lru_cache
from typing import TypeVar

from dotenv import load_dotenv
from openai import OpenAI
from pydantic import BaseModel


load_dotenv(
    Path(__file__).resolve().parents[1] / ".env"
)

T = TypeVar("T", bound=BaseModel)


@lru_cache(maxsize=1)
def get_client() -> OpenAI:

    return OpenAI(
        api_key=os.environ["OPENAI_API_KEY"],
        base_url=os.environ["OPENAI_BASE_URL"],
        
        # LLM 응답 제한 시간
        timeout=float(
            os.getenv("OPENAI_TIMEOUT", "120")
        ),

        # 테스트 중 중복 API 호출 방지
        max_retries=0
    )


def get_model() -> str:

    return os.environ["OPENAI_MODEL"]


# 일반 텍스트 응답
def generate_text(
    system_prompt: str,
    user_prompt: str
) -> str:

    client = get_client()

    response = client.chat.completions.create(
        model=get_model(),
        messages=[
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": user_prompt
            }
        ]
    )

    content = response.choices[0].message.content

    if not content:
        raise RuntimeError("Empty LLM response")

    return content.strip()


# JSON 구조화 응답
def generate_structured(
    system_prompt: str,
    user_prompt: str,
    response_schema: type[T]
) -> T:

    schema = json.dumps(
        response_schema.model_json_schema(),
        ensure_ascii=False
    )

    structured_prompt = (
        system_prompt
        + "\n\n"
        + "반드시 아래 JSON Schema에 맞춰 응답하세요.\n"
        + "설명이나 Markdown 없이 JSON만 반환하세요.\n"
        + schema
    )

    content = generate_text(
        system_prompt=structured_prompt,
        user_prompt=user_prompt
    )

    # Markdown 코드 블록 제거
    if content.startswith("```"):

        lines = content.splitlines()

        if lines[-1].strip() == "```":
            content = "\n".join(lines[1:-1]).strip()

    try:

        return response_schema.model_validate_json(
            content
        )

    except ValueError as error:

        raise RuntimeError(
            "Invalid structured LLM response"
        ) from error