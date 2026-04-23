"""
PharmaField CRM — AI-First HCP Module
FastAPI Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from database.session import init_db, AsyncSessionLocal
from routers import hcp_router, interaction_router, chat_router
from routers.hcp_router import seed_demo_hcps


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize DB and seed demo data on startup."""
    await init_db()
    async with AsyncSessionLocal() as db:
        await seed_demo_hcps(db)
    yield


app = FastAPI(
    title="PharmaField CRM — HCP Module",
    description="""
## AI-First CRM for Life Sciences Field Representatives

### Features
- **Log Interaction** via structured form or natural language chat
- **LangGraph Agent** with 5 specialized tools
- **Groq LLM** (gemma2-9b-it) for AI enrichment
- **Sentiment Analysis** on interaction notes
- **Follow-up Recommendations** powered by AI
- **HCP History Retrieval** with relationship summaries

### LangGraph Tools
1. `log_interaction_tool` — Extract structured data from free text
2. `edit_interaction_tool` — Modify stored interactions
3. `sentiment_analysis_tool` — Classify HCP sentiment & intent
4. `followup_recommendation_tool` — Generate next-best-actions
5. `hcp_history_retriever_tool` — Fetch past interaction history
    """,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(hcp_router)
app.include_router(interaction_router)
app.include_router(chat_router)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "PharmaField CRM — HCP Module",
        "status": "running",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
