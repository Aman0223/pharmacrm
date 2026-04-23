from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime


# ─── HCP Schemas ──────────────────────────────────────────────────────────────

class HCPCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    territory: Optional[str] = None


class HCPResponse(BaseModel):
    id: int
    name: str
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    territory: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Interaction Schemas ───────────────────────────────────────────────────────

class InteractionCreate(BaseModel):
    hcp_id: int
    interaction_type: str = "Meeting"
    date: str = Field(..., description="DD-MM-YYYY")
    time: str = ""
    attendees: str = ""
    topics_discussed: str = ""
    materials_shared: str = ""
    samples_distributed: str = ""
    sentiment: str = "Neutral"
    outcomes: str = ""
    follow_up_actions: str = ""
    source: str = "form"
    raw_chat_input: str = ""


class InteractionUpdate(BaseModel):
    interaction_type: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    attendees: Optional[str] = None
    topics_discussed: Optional[str] = None
    materials_shared: Optional[str] = None
    samples_distributed: Optional[str] = None
    sentiment: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None


class FollowUpResponse(BaseModel):
    id: int
    interaction_id: int
    action: str
    due_date: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class InteractionResponse(BaseModel):
    id: int
    hcp_id: int
    interaction_type: str
    date: str
    time: str
    attendees: str
    topics_discussed: str
    materials_shared: str
    samples_distributed: str
    sentiment: str
    outcomes: str
    follow_up_actions: str
    ai_summary: str
    ai_suggested_followups: List[str]
    source: str
    created_at: datetime
    updated_at: datetime
    hcp: Optional[HCPResponse] = None
    followups: List[FollowUpResponse] = []

    class Config:
        from_attributes = True


# ─── Chat Schemas ─────────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str   # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []
    hcp_id: Optional[int] = None


class ChatResponse(BaseModel):
    reply: str
    extracted_data: Optional[dict] = None
    tool_used: Optional[str] = None
    suggested_followups: List[str] = []


# ─── Agent / Tool Schemas ─────────────────────────────────────────────────────

class ExtractedInteraction(BaseModel):
    hcp_name: Optional[str] = None
    interaction_type: str = "Meeting"
    date: Optional[str] = None
    time: Optional[str] = None
    attendees: str = ""
    topics_discussed: str = ""
    materials_shared: str = ""
    samples_distributed: str = ""
    sentiment: str = "Neutral"
    outcomes: str = ""
    follow_up_actions: str = ""
    summary: str = ""
    suggested_followups: List[str] = []
