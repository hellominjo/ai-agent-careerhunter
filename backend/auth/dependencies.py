
import os

from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from supabase import create_client
from supabase.lib.client_options import SyncClientOptions

from db.client import get_supabase


security = HTTPBearer(auto_error=False)


def get_auth_client():

    url = os.environ["SUPABASE_URL"]
    key = os.environ["SUPABASE_PUBLISHABLE_KEY"]

    return create_client(
        url,
        key,
        options=SyncClientOptions(
            auto_refresh_token=False,
            persist_session=False,
        )
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None
    = Depends(security)
) -> str:

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials

    try:
        response = (
            get_auth_client()
            .auth.get_user(token)
        )

        user = response.user

    except Exception as error:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"}
        ) from error

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found."
        )

    return str(user.id)
