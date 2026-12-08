# 사용자 데이터 정의

from pydantic import BaseModel, Field

class CareerProfile(BaseModel):
    employment_type: str
    target_role: str = Field(min_length=1)
    experience: str
    region: str
    expected_salary: str = ""
    career_summary: str = ""