from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from typing import List, Optional

from database.session import get_db
from models.models import HCP
from schemas.schemas import HCPCreate, HCPResponse

router = APIRouter(prefix="/hcp", tags=["HCP"])

# Seed data for demo
_SEED_HCPS = [
    {"name": "Dr. Priya Sharma",  "specialty": "Oncology",      "hospital": "City Cancer Centre",       "email": "priya.sharma@citycancer.com",  "territory": "Mumbai North"},
    {"name": "Dr. Rahul Patel",   "specialty": "Cardiology",    "hospital": "Heart Care Hospital",      "email": "rahul.patel@heartcare.com",    "territory": "Pune Central"},
    {"name": "Dr. Anjali Singh",   "specialty": "Neurology",     "hospital": "Neuro Institute",          "email": "anjali.singh@neuro.com",       "territory": "Delhi South"},
    {"name": "Dr. Vikram Mehta",  "specialty": "Pulmonology",   "hospital": "Lung Health Centre",       "email": "vikram.mehta@lunghealth.com",  "territory": "Bangalore"},
    {"name": "Dr. Sunita Gupta",  "specialty": "Endocrinology", "hospital": "Diabetes & Hormone Clinic","email": "sunita.gupta@dhc.com",         "territory": "Hyderabad"},
    {"name": "Dr. Arun Kumar",    "specialty": "Gastroenterology","hospital": "GI Wellness Hospital",   "email": "arun.kumar@giwellness.com",    "territory": "Chennai"},
    {"name": "Dr. Meera Nair",    "specialty": "Rheumatology",  "hospital": "Joint Care Centre",        "email": "meera.nair@jointcare.com",     "territory": "Kochi"},
    {"name": "Dr. Sanjay Joshi",  "specialty": "Hematology",    "hospital": "Blood & Marrow Institute", "email": "sanjay.joshi@bmi.com",         "territory": "Ahmedabad"},
]


@router.on_event("startup")
async def seed_hcps():
    """Auto-seed demo HCPs on startup."""
    pass  # Handled in main.py startup


@router.get("/", response_model=List[HCPResponse])
async def list_hcps(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(HCP).order_by(HCP.name))
    return result.scalars().all()


@router.get("/search", response_model=List[HCPResponse])
async def search_hcps(
    q: str = Query(default="", description="Search by name, specialty, or hospital"),
    db: AsyncSession = Depends(get_db),
):
    if not q.strip():
        result = await db.execute(select(HCP).order_by(HCP.name).limit(20))
        return result.scalars().all()

    pattern = f"%{q.strip()}%"
    stmt = select(HCP).where(
        or_(
            HCP.name.ilike(pattern),
            HCP.specialty.ilike(pattern),
            HCP.hospital.ilike(pattern),
        )
    ).order_by(HCP.name).limit(10)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/", response_model=HCPResponse, status_code=201)
async def create_hcp(payload: HCPCreate, db: AsyncSession = Depends(get_db)):
    hcp = HCP(**payload.model_dump())
    db.add(hcp)
    await db.flush()
    await db.refresh(hcp)
    return hcp


@router.get("/{hcp_id}", response_model=HCPResponse)
async def get_hcp(hcp_id: int, db: AsyncSession = Depends(get_db)):
    hcp = await db.get(HCP, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail=f"HCP {hcp_id} not found")
    return hcp


async def seed_demo_hcps(db: AsyncSession):
    """Seed demo HCPs if table is empty."""
    result = await db.execute(select(HCP).limit(1))
    if result.scalars().first():
        return
    for data in _SEED_HCPS:
        hcp = HCP(**data)
        db.add(hcp)
    await db.commit()
