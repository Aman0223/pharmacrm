"""
LangGraph HCP Interaction Agent
================================
Tools:
  1. log_interaction_tool       — Extract structured data from free text + summarize
  2. edit_interaction_tool      — Modify a stored interaction by ID
  3. sentiment_analysis_tool    — Deep sentiment + intent classification
  4. followup_recommendation_tool — Generate personalized next-best-actions
  5. hcp_history_retriever_tool — Fetch & summarize past HCP interaction history

Graph Flow:
  [START] → agent_node → (tool_needed?) → tool_node → agent_node → [END]
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Annotated, Sequence, TypedDict, Optional

from langchain_core.messages import (
    BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage
)
from langchain_core.tools import tool
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

from services.llm_service import get_llm, get_llm_smart, safe_json_parse

# ─── In-memory interaction store (replaced by DB calls in router) ─────────────
_interaction_store: dict[str, dict] = {}
_hcp_store: dict[int, dict] = {
    1: {"id": 1, "name": "Dr. Priya Sharma",  "specialty": "Oncology",       "hospital": "City Cancer Centre"},
    2: {"id": 2, "name": "Dr. Rahul Patel",   "specialty": "Cardiology",     "hospital": "Heart Care Hospital"},
    3: {"id": 3, "name": "Dr. Anjali Singh",   "specialty": "Neurology",      "hospital": "Neuro Institute"},
    4: {"id": 4, "name": "Dr. Vikram Mehta",  "specialty": "Pulmonology",    "hospital": "Lung Health Centre"},
    5: {"id": 5, "name": "Dr. Sunita Gupta",  "specialty": "Endocrinology",  "hospital": "Diabetes & Hormone Clinic"},
}


# ══════════════════════════════════════════════════════════════════════════════
# TOOL 1 — Log Interaction
# ══════════════════════════════════════════════════════════════════════════════
@tool
def log_interaction_tool(free_text: str) -> str:
    """
    Extracts a structured HCP interaction record from a sales rep's free-text
    description. Uses the LLM to perform entity extraction, sentiment inference,
    and generates an AI summary plus 3 follow-up suggestions.

    Args:
        free_text: Natural language description of the interaction.

    Returns:
        JSON string with the structured interaction record.
    """
    llm = get_llm()

    extraction_prompt = f"""You are a Life Sciences CRM assistant. Extract structured data from a pharma sales rep's interaction note.

Input: "{free_text}"

Return ONLY a valid JSON object with these exact keys (no markdown, no explanation):
{{
  "hcp_name": "full name with title if mentioned, else empty string",
  "interaction_type": "Meeting|Call|Email|Conference|Virtual Meeting",
  "date": "today's date in DD-MM-YYYY format if not mentioned",
  "time": "HH:MM format if mentioned, else empty string",
  "attendees": "comma-separated names if mentioned, else empty string",
  "topics_discussed": "detailed summary of topics",
  "materials_shared": "product brochures, PDFs etc. if mentioned, else empty string",
  "samples_distributed": "samples given if mentioned, else empty string",
  "sentiment": "Positive|Neutral|Negative",
  "outcomes": "what was agreed or decided",
  "follow_up_actions": "immediate next steps",
  "summary": "2-sentence professional CRM summary"
}}"""

    response = llm.invoke([HumanMessage(content=extraction_prompt)])
    extracted = safe_json_parse(response.content, {})

    # Generate follow-up suggestions with the smarter model
    llm_smart = get_llm_smart()
    followup_prompt = f"""You are a pharma sales coach. Suggest 3 specific, actionable follow-up actions for a field rep based on this interaction:

HCP: {extracted.get("hcp_name", "Unknown")}
Topics: {extracted.get("topics_discussed", "")}
Outcomes: {extracted.get("outcomes", "")}
Sentiment: {extracted.get("sentiment", "Neutral")}

Return ONLY a JSON array of 3 strings. No markdown, no explanation."""

    fu_response = llm_smart.invoke([HumanMessage(content=followup_prompt)])
    followups = safe_json_parse(fu_response.content, [])
    if not isinstance(followups, list):
        followups = [
            "Schedule follow-up meeting within 2 weeks",
            "Send requested product literature via email",
            "Update CRM with today's interaction details",
        ]

    interaction_id = f"INT-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    record = {
        "id": interaction_id,
        **extracted,
        "ai_suggested_followups": followups,
        "source": "chat",
        "raw_chat_input": free_text,
        "created_at": datetime.utcnow().isoformat(),
    }
    _interaction_store[interaction_id] = record

    return json.dumps({
        "status": "success",
        "interaction_id": interaction_id,
        "record": record,
        "message": f"Interaction logged successfully with ID {interaction_id}",
    })


# ══════════════════════════════════════════════════════════════════════════════
# TOOL 2 — Edit Interaction
# ══════════════════════════════════════════════════════════════════════════════
@tool
def edit_interaction_tool(interaction_id: str, field: str, new_value: str) -> str:
    """
    Edits a specific field of an existing interaction record. Maintains a full
    audit trail. If a content field changes, the AI summary is regenerated.

    Args:
        interaction_id: The ID of the interaction to edit (e.g. INT-20240101120000).
        field: The field name to update (e.g. 'outcomes', 'sentiment').
        new_value: The new value to set.

    Returns:
        JSON string confirming the edit with the updated record.
    """
    if interaction_id not in _interaction_store:
        return json.dumps({"status": "error", "message": f"Interaction {interaction_id} not found."})

    record = _interaction_store[interaction_id]
    allowed_fields = {
        "interaction_type", "date", "time", "attendees",
        "topics_discussed", "materials_shared", "samples_distributed",
        "sentiment", "outcomes", "follow_up_actions"
    }

    if field not in allowed_fields:
        return json.dumps({"status": "error", "message": f"Field '{field}' is not editable. Allowed: {sorted(allowed_fields)}"})

    old_value = record.get(field, "")
    record[field] = new_value
    record["updated_at"] = datetime.utcnow().isoformat()

    if "audit_log" not in record:
        record["audit_log"] = []
    record["audit_log"].append({
        "timestamp": datetime.utcnow().isoformat(),
        "field": field,
        "old_value": old_value,
        "new_value": new_value,
    })

    # Regenerate AI summary when content fields change
    if field in {"topics_discussed", "outcomes", "follow_up_actions"}:
        llm = get_llm()
        regen_prompt = f"""Rewrite the CRM summary for this updated interaction in exactly 2 professional sentences.
Topics: {record.get('topics_discussed', '')}
Outcomes: {record.get('outcomes', '')}"""
        resp = llm.invoke([HumanMessage(content=regen_prompt)])
        record["summary"] = resp.content.strip()

    _interaction_store[interaction_id] = record

    return json.dumps({
        "status": "success",
        "interaction_id": interaction_id,
        "field_updated": field,
        "old_value": old_value,
        "new_value": new_value,
        "record": record,
        "message": f"Field '{field}' updated successfully.",
    })


# ══════════════════════════════════════════════════════════════════════════════
# TOOL 3 — Sentiment Analysis
# ══════════════════════════════════════════════════════════════════════════════
@tool
def sentiment_analysis_tool(text: str, hcp_name: str = "") -> str:
    """
    Performs deep sentiment and intent analysis on interaction notes or chat
    messages. Returns sentiment score, detected emotions, HCP intent, key
    concerns, and one actionable guidance sentence for the rep.

    Args:
        text: The text to analyze (interaction notes, chat message, etc.).
        hcp_name: Optional HCP name for context.

    Returns:
        JSON string with detailed sentiment analysis.
    """
    llm = get_llm()

    prompt = f"""You are a pharma sales intelligence analyst. Analyze the sentiment and HCP intent in this text.

Text: "{text}"
HCP: {hcp_name or "Unknown"}

Return ONLY a valid JSON object (no markdown):
{{
  "sentiment": "Positive|Neutral|Negative",
  "confidence": 0.85,
  "emotions_detected": ["interested", "skeptical"],
  "engagement_level": "High|Medium|Low",
  "hcp_intent": "ready_to_prescribe|needs_more_info|not_interested|follow_up_needed|requires_clinical_data",
  "key_concerns": ["concern1", "concern2"],
  "positive_signals": ["signal1"],
  "rep_guidance": "One specific, actionable sentence for the sales rep."
}}"""

    response = llm.invoke([HumanMessage(content=prompt)])
    result = safe_json_parse(response.content, {
        "sentiment": "Neutral",
        "confidence": 0.5,
        "emotions_detected": ["neutral"],
        "engagement_level": "Medium",
        "hcp_intent": "follow_up_needed",
        "key_concerns": [],
        "positive_signals": [],
        "rep_guidance": "Continue building the relationship with targeted follow-ups.",
    })

    return json.dumps({"status": "success", "hcp_name": hcp_name, "analysis": result})


# ══════════════════════════════════════════════════════════════════════════════
# TOOL 4 — Follow-Up Recommendation
# ══════════════════════════════════════════════════════════════════════════════
@tool
def followup_recommendation_tool(
    hcp_name: str,
    specialty: str = "",
    last_interaction_summary: str = "",
    sentiment: str = "Neutral",
) -> str:
    """
    Generates personalized next-best-action recommendations for a field rep
    preparing for their next HCP visit. Considers specialty, sentiment, and
    recent interaction context.

    Args:
        hcp_name: Name of the HCP.
        specialty: HCP's medical specialty.
        last_interaction_summary: Summary of the most recent interaction.
        sentiment: Sentiment from last interaction (Positive/Neutral/Negative).

    Returns:
        JSON string with structured follow-up recommendations.
    """
    llm = get_llm_smart()

    prompt = f"""You are a senior pharma sales coach. Generate a comprehensive pre-call plan for a field rep.

HCP: {hcp_name}
Specialty: {specialty or "General"}
Last Interaction: {last_interaction_summary or "No previous interaction recorded"}
Last Sentiment: {sentiment}

Return ONLY a valid JSON object (no markdown):
{{
  "priority_actions": ["action1", "action2", "action3"],
  "talking_points": ["point1", "point2"],
  "materials_to_bring": ["brochure/sample1"],
  "questions_to_ask": ["question1", "question2"],
  "best_time_to_visit": "e.g. Tuesday morning",
  "relationship_tip": "One sentence on how to strengthen this relationship.",
  "expected_objections": ["objection1"],
  "objection_responses": ["response1"]
}}"""

    response = llm.invoke([HumanMessage(content=prompt)])
    result = safe_json_parse(response.content, {
        "priority_actions": ["Schedule follow-up meeting"],
        "talking_points": ["Product efficacy data"],
        "materials_to_bring": ["Product brochure"],
        "questions_to_ask": ["What are your current treatment preferences?"],
        "best_time_to_visit": "Morning slots preferred",
        "relationship_tip": "Focus on clinical evidence relevant to their specialty.",
        "expected_objections": [],
        "objection_responses": [],
    })

    return json.dumps({
        "status": "success",
        "hcp_name": hcp_name,
        "recommendations": result,
    })


# ══════════════════════════════════════════════════════════════════════════════
# TOOL 5 — HCP History Retriever
# ══════════════════════════════════════════════════════════════════════════════
@tool
def hcp_history_retriever_tool(hcp_name: str, limit: int = 5) -> str:
    """
    Retrieves past interaction history for a specific HCP from the in-memory
    store and generates an LLM-powered relationship summary.

    Args:
        hcp_name: The name (or partial name) of the HCP to look up.
        limit: Maximum number of past interactions to return.

    Returns:
        JSON string with interaction history and a relationship summary.
    """
    matches = [
        record for record in _interaction_store.values()
        if hcp_name.lower() in record.get("hcp_name", "").lower()
    ]
    matches.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    matches = matches[:limit]

    relationship_summary = "No prior interactions found."
    if matches:
        llm = get_llm()
        history_lines = "\n".join([
            f"- {r['date']}: {r.get('interaction_type','Meeting')} | Topics: {r.get('topics_discussed','')[:80]} | Sentiment: {r.get('sentiment','Neutral')}"
            for r in matches
        ])
        summary_prompt = f"""Write a 2-sentence relationship summary for a pharma rep reviewing their history with {hcp_name}:

History:
{history_lines}

Be specific about engagement trends and key topics discussed."""

        resp = llm.invoke([HumanMessage(content=summary_prompt)])
        relationship_summary = resp.content.strip()

    return json.dumps({
        "status": "success",
        "hcp_name": hcp_name,
        "total_found": len(matches),
        "interactions": matches,
        "relationship_summary": relationship_summary,
    })


# ══════════════════════════════════════════════════════════════════════════════
# LANGGRAPH AGENT GRAPH
# ══════════════════════════════════════════════════════════════════════════════

TOOLS = [
    log_interaction_tool,
    edit_interaction_tool,
    sentiment_analysis_tool,
    followup_recommendation_tool,
    hcp_history_retriever_tool,
]

SYSTEM_PROMPT = """You are an intelligent AI assistant embedded in a Life Sciences CRM platform.
You help pharma field representatives manage their HCP (Healthcare Professional) interactions.

You have access to these tools:
1. log_interaction_tool        — Log a new interaction from free text
2. edit_interaction_tool       — Edit an existing interaction by ID and field
3. sentiment_analysis_tool     — Analyze sentiment from notes or chat
4. followup_recommendation_tool — Get personalized next-best-action suggestions
5. hcp_history_retriever_tool  — Retrieve past interactions for an HCP

RULES:
- Always use a tool when user intent matches a tool capability.
- After a tool call, summarize the result clearly for the rep.
- For logging: extract all details from the user's message.
- Keep responses professional, concise, and action-oriented.
- If user says "log", "record", "met", "visited", "called" → use log_interaction_tool.
- If user says "history", "past", "previous", "last time" → use hcp_history_retriever_tool.
- If user says "suggest", "recommend", "what should I do", "prepare" → use followup_recommendation_tool.
- If user says "sentiment", "analyze", "how did they feel" → use sentiment_analysis_tool.
- If user says "edit", "update", "change", "modify" → use edit_interaction_tool."""


class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], add_messages]


def _agent_node(state: AgentState) -> AgentState:
    """Call the LLM with tools bound."""
    llm = get_llm_smart(temperature=0.2)
    llm_with_tools = llm.bind_tools(TOOLS)
    messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(state["messages"])
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}


def _should_continue(state: AgentState) -> str:
    last = state["messages"][-1]
    if hasattr(last, "tool_calls") and last.tool_calls:
        return "tools"
    return END


# Build the graph
_tool_node = ToolNode(TOOLS)

_graph_builder = StateGraph(AgentState)
_graph_builder.add_node("agent", _agent_node)
_graph_builder.add_node("tools", _tool_node)
_graph_builder.set_entry_point("agent")
_graph_builder.add_conditional_edges("agent", _should_continue)
_graph_builder.add_edge("tools", "agent")

agent_graph = _graph_builder.compile()


# ─── Public API ───────────────────────────────────────────────────────────────
async def run_agent(user_message: str, history: list[dict] = None) -> dict:
    """
    Execute the LangGraph agent with a user message and optional conversation history.

    Returns:
        {
          "reply": str,
          "tool_used": str | None,
          "extracted_data": dict | None,
          "suggested_followups": list[str]
        }
    """
    messages: list[BaseMessage] = []

    if history:
        for msg in history:
            if msg.get("role") == "user":
                messages.append(HumanMessage(content=msg["content"]))
            elif msg.get("role") == "assistant":
                messages.append(AIMessage(content=msg["content"]))

    messages.append(HumanMessage(content=user_message))

    result = await agent_graph.ainvoke({"messages": messages})

    # Extract final AI text
    ai_messages = [m for m in result["messages"] if isinstance(m, AIMessage)]
    final_reply = ai_messages[-1].content if ai_messages else "I processed your request."

    # Find tool calls and results
    tool_used = None
    extracted_data = None
    suggested_followups = []

    for msg in result["messages"]:
        if isinstance(msg, AIMessage) and hasattr(msg, "tool_calls") and msg.tool_calls:
            tool_used = msg.tool_calls[0].get("name") if msg.tool_calls else None

        if isinstance(msg, ToolMessage):
            try:
                tool_result = json.loads(msg.content)
                if tool_result.get("status") == "success":
                    if "record" in tool_result:
                        extracted_data = tool_result["record"]
                        suggested_followups = tool_result["record"].get("ai_suggested_followups", [])
                    elif "recommendations" in tool_result:
                        extracted_data = tool_result["recommendations"]
                    elif "analysis" in tool_result:
                        extracted_data = tool_result["analysis"]
            except (json.JSONDecodeError, TypeError):
                pass

    return {
        "reply": final_reply,
        "tool_used": tool_used,
        "extracted_data": extracted_data,
        "suggested_followups": suggested_followups,
    }


def get_interaction_store() -> dict:
    return _interaction_store


def get_tool_list() -> list[dict]:
    return [{"name": t.name, "description": t.description} for t in TOOLS]
