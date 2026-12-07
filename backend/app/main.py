"""FastAPI application entry point for Continual Memory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_db
from .routes import router
from .seed_data import seed_demo_memories


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(settings.db_path)
    seed_demo_memories(settings.db_path, force=False)
    yield


app = FastAPI(
    title="Continual Memory API",
    description="Adaptive Temporal Memory Management for LLM Agents (inspired by MEMCON).",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
