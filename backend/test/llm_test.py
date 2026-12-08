import sys
from pathlib import Path

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from services.llm import generate_text, get_model

def main():

    print("MODEL:", get_model())

    result = generate_text(
        system_prompt=(
            "당신은 Career Hunter의 AI 헤드헌터입니다. "
            "질문에 대한 핵심 내용만 간결하게 답변합니다. "
            "추가 설명이나 인사말은 작성하지 않습니다."
        ),
        user_prompt=(
            "개발자 출신 PM에게 적합한 AI 관련 직무 3개를 "
            "직무명만 한 줄씩 작성해 주세요."
        )
    )

    print(result)


if __name__ == "__main__":
    main()