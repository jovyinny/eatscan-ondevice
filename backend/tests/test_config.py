from app.config import Settings


def test_allowed_api_keys_are_trimmed_and_empty_entries_are_removed() -> None:
    settings = Settings(api_keys=" first-key, ,second-key ")

    assert settings.allowed_api_keys == ["first-key", "second-key"]


def test_allowed_origins_are_trimmed_and_empty_entries_are_removed() -> None:
    settings = Settings(cors_origins=" https://one.example, ,https://two.example ")

    assert settings.allowed_origins == [
        "https://one.example",
        "https://two.example",
    ]
