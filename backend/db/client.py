import os

from pathlib import Path
from functools import lru_cache
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv(
    Path(__file__).resolve().parents[1] / ".env"
)


@lru_cache(maxsize=1)
def get_supabase() -> Client:

    url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

    if not url or not key:
        raise RuntimeError(
            "Supabase environment variables are missing."
        )

    return create_client(url, key)


def get_schema() -> str:
    return os.getenv("SUPABASE_SCHEMA", "careerhunter").strip()


def get_db():
    return get_supabase().schema(get_schema())


def get_table(table_name: str):
    return get_db().table(table_name)