from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None)

    database_url: str
    jwt_secret: str
    jwt_algorithm: str
    jwt_expiration_minutes: int


settings = Settings()
