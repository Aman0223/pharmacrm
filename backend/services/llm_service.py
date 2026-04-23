"""
Groq LLM wrapper — single place to configure the LLM used by all agents.
Model: gemma2-9b-it  (fast, capable, free tier available)
"""
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from config import get_settings
import json
import re

settings = get_settings()


def get_llm(model: str = "gemma2-9b-it", temperature: float = 0.2) -> ChatGroq:
    """Return a configured ChatGroq LLM instance."""
    return ChatGroq(
        api_key=settings.groq_api_key,
        model=model,
        temperature=temperature,
        max_tokens=2048,
    )


def get_llm_smart(temperature: float = 0.3) -> ChatGroq:
    """Return a more capable model for complex reasoning."""
    return ChatGroq(
        api_key=settings.groq_api_key,
        model="llama-3.3-70b-versatile",
        temperature=temperature,
        max_tokens=2048,
    )


def clean_json_response(text: str) -> str:
    """Strip markdown fences from LLM JSON output."""
    text = text.strip()
    # Remove ```json ... ``` or ``` ... ```
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


def safe_json_parse(text: str, fallback: dict = None) -> dict:
    """Parse JSON from LLM response, return fallback on error."""
    try:
        return json.loads(clean_json_response(text))
    except (json.JSONDecodeError, ValueError):
        return fallback or {}
