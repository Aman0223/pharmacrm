from fastapi import APIRouter, HTTPException
from schemas.schemas import ChatRequest, ChatResponse
from agents.hcp_agent import run_agent, get_tool_list, get_interaction_store

router = APIRouter(prefix="/chat", tags=["Chat / AI Agent"])


@router.post("/chat-process", response_model=ChatResponse)
async def chat_process(payload: ChatRequest):
    """
    Primary AI endpoint. Routes user message through the LangGraph agent.
    The agent decides which tool to invoke (log, edit, sentiment, etc.)
    and returns a structured response.
    """
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    history = [msg.model_dump() for msg in payload.history]

    try:
        result = await run_agent(payload.message, history)
        return ChatResponse(
            reply=result["reply"],
            extracted_data=result.get("extracted_data"),
            tool_used=result.get("tool_used"),
            suggested_followups=result.get("suggested_followups", []),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


@router.get("/tools")
def list_tools():
    """List all 5 available LangGraph tools."""
    return {"tools": get_tool_list()}


@router.get("/agent-interactions")
def agent_interactions():
    """Return all interactions logged via chat (in-memory)."""
    store = get_interaction_store()
    return {
        "count": len(store),
        "interactions": list(store.values()),
    }
