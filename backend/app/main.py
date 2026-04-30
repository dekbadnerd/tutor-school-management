from fastapi import FastAPI

from .routes import router

app = FastAPI(title="Tutor School Management MVP")
app.include_router(router)
