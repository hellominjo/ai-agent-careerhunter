
from db.client import get_table
from schemas.profile import CareerProfile


TABLE_NAME = "profiles"


# 프로필 등록 및 갱신
def save_profile(
    user_id: str,
    profile: CareerProfile
) -> dict:

    record = profile.model_dump(mode="json")
    record["id"] = user_id

    response = (
        get_table(TABLE_NAME)
        .upsert(
            record,
            on_conflict="id"
        )
        .execute()
    )

    if not response.data:
        raise RuntimeError("Failed to save profile.")

    return response.data[0]


# 사용자 프로필 조회
def get_profile(
    user_id: str
) -> dict | None:

    response = (
        get_table(TABLE_NAME)
        .select("*")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        return None

    return response.data[0]


# 프로필 등록 여부 확인
def has_profile(user_id: str) -> bool:

    return get_profile(user_id) is not None
