from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List

from database.session import get_db
from models.models import Interaction, HCP, FollowUp
from schemas.schemas import InteractionCreate, InteractionUpdate, InteractionResponse
from services.llm_service import get_llm, safe_json_parse
from langchain_core.messages import HumanMessage

router = APIRouter(prefix="/interactions", tags=["Interactions"])


async def _enrich_with_ai(interaction: Interaction, topics: str, outcomes: str) -> None:
    """Generate AI summary and follow-up suggestions for a new interaction."""
    llm = get_llm()
    prompt = f"""Write a 2-sentence professional CRM summary for this HCP interaction:
Topics discussed: {topics}
Outcomes: {outcomes}
Keep it factual and professional."""
    resp = llm.invoke([HumanMessage(content=prompt)])
    interaction.ai_summary = resp.content.strip()

    from services.llm_service import get_llm_smart
    llm_smart = get_llm_smart()
    fu_prompt = f"""Suggest 3 specific follow-up actions for a pharma rep after this interaction:
Topics: {topics}
Outcomes: {outcomes}
Return ONLY a JSON array of 3 strings."""
    fu_resp = llm_smart.invoke([HumanMessage(content=fu_prompt)])
    followups = safe_json_parse(fu_resp.content, [])
    if isinstance(followups, list) and followups:
        interaction.ai_suggested_followups = followups[:3]
    else:
        interaction.ai_suggested_followups = [
            "Schedule follow-up meeting within 2 weeks",
            "Send requested clinical literature",
            "Update CRM with interaction notes",
        ]


@router.post("/log-interaction", response_model=InteractionResponse, status_code=201)
async def log_interaction(
    payload: InteractionCreate,
    db: AsyncSession = Depends(get_db),
):
    """Log a new HCP interaction (from structured form)."""
    hcp = await db.get(HCP, payload.hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail=f"HCP {payload.hcp_id} not found")

    interaction = Interaction(**payload.model_dump())
    db.add(interaction)
    await db.flush()

    # AI enrichment
    if payload.topics_discussed or payload.outcomes:
        await _enrich_with_ai(interaction, payload.topics_discussed, payload.outcomes)

    # Save follow-ups to FollowUp table
    if interaction.ai_suggested_followups:
        for action in interaction.ai_suggested_followups:
            fu = FollowUp(interaction_id=interaction.id, action=action)
            db.add(fu)

    await db.flush()
    await db.refresh(interaction)

    # Load relationships
    stmt = (
        select(Interaction)
        .where(Interaction.id == interaction.id)
        .options(selectinload(Interaction.hcp), selectinload(Interaction.followups))
    )
    result = await db.execute(stmt)
    return result.scalars().first()


@router.put("/edit-interaction/{interaction_id}", response_model=InteractionResponse)
async def edit_interaction(
    interaction_id: int,
    payload: InteractionUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Edit an existing interaction."""
    interaction = await db.get(Interaction, interaction_id)
    if not interaction:
        raise HTTPException(status_code=404, detail=f"Interaction {interaction_id} not found")

    update_data = payload.model_dump(exclude_none=True)
    for field, value in update_data.items():
        setattr(interaction, field, value)

    if any(f in update_data for f in ("topics_discussed", "outcomes")):
        await _enrich_with_ai(
            interaction,
            interaction.topics_discussed,
            interaction.outcomes,
        )

    await db.flush()
    await db.refresh(interaction)

    stmt = (
        select(Interaction)
        .where(Interaction.id == interaction_id)
        .options(selectinload(Interaction.hcp), selectinload(Interaction.followups))
    )
    result = await db.execute(stmt)
    return result.scalars().first()


@router.get("/hcp-history/{hcp_id}", response_model=List[InteractionResponse])
async def hcp_history(
    hcp_id: int = Path(..., description="HCP database ID"),
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve all past interactions for an HCP."""
    hcp = await db.get(HCP, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail=f"HCP {hcp_id} not found")

    stmt = (
        select(Interaction)
        .where(Interaction.hcp_id == hcp_id)
        .options(selectinload(Interaction.hcp), selectinload(Interaction.followups))
        .order_by(Interaction.created_at.desc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/all", response_model=List[InteractionResponse])
async def all_interactions(db: AsyncSession = Depends(get_db)):
    """Return all interactions (for dashboard)."""
    stmt = (
        select(Interaction)
        .options(selectinload(Interaction.hcp), selectinload(Interaction.followups))
        .order_by(Interaction.created_at.desc())
        .limit(50)
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{interaction_id}", response_model=InteractionResponse)
async def get_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    """Get a single interaction by ID."""
    stmt = (
        select(Interaction)
        .where(Interaction.id == interaction_id)
        .options(selectinload(Interaction.hcp), selectinload(Interaction.followups))
    )
    result = await db.execute(stmt)
    interaction = result.scalars().first()
    if not interaction:
        raise HTTPException(status_code=404, detail=f"Interaction {interaction_id} not found")
    return interaction
