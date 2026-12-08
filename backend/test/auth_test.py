
from getpass import getpass

from supabase_auth.errors import AuthApiError
from auth.dependencies import get_auth_client


def test_auth():

    email = input("Email: ").strip()
    password = getpass("Password: ")

    supabase = get_auth_client()

    try:
        response = supabase.auth.sign_in_with_password({
            "email": email,
            "password": password
        })

    except AuthApiError as error:
        print("\n[Authentication Failed]")
        print(f"Message: {error}")
        return

    if not response.session or not response.user:
        print("Login failed.")
        return

    print("=" * 50)
    print("Authentication Success")
    print("=" * 50)

    print("User ID:", response.user.id)
    print("Email:", response.user.email)

    print("\nAccess Token:")
    print(response.session.access_token)


if __name__ == "__main__":
    test_auth()
