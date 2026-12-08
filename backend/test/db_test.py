import os
import sys

from pathlib import Path
from db.client import get_table, get_schema

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

print("Supabase URL:", os.getenv("SUPABASE_URL"))
print("Schema:", get_schema())

TABLES = [
    "profiles",
    "jobs",
    "job_matches",
    "coaching_history",
    "saved_jobs",
    "notifications",
]


def test_connection():

    print("=" * 50)
    print("Career Hunter - Supabase Test")
    print("=" * 50)
    print("Schema:", get_schema())

    success = 0

    for table_name in TABLES:
        try:
            response = (
                get_table(table_name)
                .select("id", count="exact")
                .limit(1)
                .execute()
            )

            print(
                f"[OK] {table_name}: "
                f"{response.count} records"
            )

            success += 1

        except Exception as error:
            print(f"[ERROR] {table_name}: {error}")

    print("=" * 50)
    print(f"Test Result: {success}/{len(TABLES)}")

    if success == len(TABLES):
        print("Supabase Connection Success!")
    else:
        print("Supabase Connection Failed!")


if __name__ == "__main__":
    test_connection()