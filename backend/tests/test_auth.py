import asyncio

import pytest
from fastapi import HTTPException

from app.dependencies import validate_api_key


def test_valid_client_api_key_is_accepted() -> None:
    assert asyncio.run(validate_api_key("ci-test-client")) == "ci-test-client"


def test_invalid_client_api_key_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(validate_api_key("invalid-client"))

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Invalid API key"
