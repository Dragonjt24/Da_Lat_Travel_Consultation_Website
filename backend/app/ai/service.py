from __future__ import annotations

import json
from datetime import time
from decimal import Decimal
from typing import Protocol
from uuid import UUID

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.models import AIConsultation, AIProposal, Account, Location
from app.schemas.domain import (
    ConsultationHistoryItem,
    ConsultationRequest,
    RecommendationItem,
    RecommendationOutput,
)
from app.services.exceptions import InvalidLocationFilterError, OwnershipError


class AIProvider(Protocol):
    name: str

    async def complete_json(self, prompt: str) -> str: ...


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    async def complete_json(self, prompt: str) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                url,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
            )
        res.raise_for_status()
        data = res.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]


class OpenAIProvider:
    name = "openai"

    def __init__(self, api_key: str) -> None:
        self.api_key = api_key

    async def complete_json(self, prompt: str) -> str:
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "model": "gpt-4o-mini",
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
        res.raise_for_status()
        return res.json()["choices"][0]["message"]["content"]


def select_provider() -> AIProvider | None:
    if settings.AI_PROVIDER.lower() == "openai" and settings.OPENAI_API_KEY:
        return OpenAIProvider(settings.OPENAI_API_KEY)
    if settings.GEMINI_API_KEY:
        return GeminiProvider(settings.GEMINI_API_KEY, settings.GEMINI_MODEL)
    if settings.OPENAI_API_KEY:
        return OpenAIProvider(settings.OPENAI_API_KEY)
    return None


SESSION_SLOTS = [
    ("Sáng", time(8, 30), time(10, 30)),
    ("Trưa", time(11, 30), time(13, 30)),
    ("Chiều", time(14, 30), time(17, 0)),
    ("Tối", time(18, 30), time(20, 30)),
]


class AIConsultationService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _rank_candidates(self, locations: list[Location], request: ConsultationRequest) -> list[Location]:
        terms = {t.strip().lower() for t in request.preferences if t.strip()}
        priority_set = set(request.priority_location_ids)

        def sort_key(loc: Location):
            cat_text = " ".join(c.name for c in (loc.categories or []))
            haystack = f"{loc.name} {loc.short_description or ''} {loc.description or ''} {cat_text}".lower()
            matches = sum(1 for t in terms if t in haystack)
            is_priority = 1 if loc.id in priority_set else 0
            min_price = loc.price_min or Decimal("0")
            return (-is_priority, -matches, min_price, loc.name)

        return sorted(locations, key=sort_key)

    def _build_deterministic_from_db(
        self,
        ranked: list[Location],
        request: ConsultationRequest,
    ) -> RecommendationOutput:
        proposals: list[RecommendationItem] = []
        remaining = request.budget
        per_day_slots = min(4, len(SESSION_SLOTS))
        max_items = min(len(ranked), request.duration_days * per_day_slots)

        for idx in range(max_items):
            loc = ranked[idx]
            day = (idx // per_day_slots) + 1
            if day > request.duration_days:
                break
            period, start_t, end_t = SESSION_SLOTS[idx % per_day_slots]
            avg_ticket = ((loc.price_min or Decimal("0")) + (loc.price_max or loc.price_min or Decimal("0"))) / Decimal("2")
            est_cost = (avg_ticket * Decimal(request.number_of_people)).quantize(Decimal("1"))
            if est_cost > remaining and (loc.price_min or Decimal("0")) > 0:
                continue
            remaining -= est_cost

            proposals.append(
                RecommendationItem(
                    location_id=loc.id,
                    location_name=loc.name,
                    location_address=loc.address,
                    day=day,
                    session_period=period,
                    start_time=start_t,
                    end_time=end_t,
                    estimated_cost=est_cost,
                    transport_note=request.transport or "Xe máy / Taxi nội thành",
                    reason=f"Gợi ý buổi {period.lower()} tại {loc.name} ({loc.district or 'Đà Lạt'}). {loc.short_description or ''}".strip(),
                    score=Decimal(str(max(72, 96 - idx * 2))),
                )
            )

        if not proposals and ranked:
            loc = ranked[0]
            proposals.append(
                RecommendationItem(
                    location_id=loc.id,
                    location_name=loc.name,
                    location_address=loc.address,
                    day=1,
                    session_period="Sáng",
                    start_time=time(8, 30),
                    end_time=time(10, 30),
                    estimated_cost=min(request.budget, (loc.price_min or Decimal("0")) * request.number_of_people),
                    transport_note=request.transport or "Tự túc",
                    reason=f"Điểm đến tối ưu ngân sách từ dữ liệu Đà Lạt: {loc.name}.",
                    score=Decimal("82"),
                )
            )

        total_est = sum((p.estimated_cost for p in proposals), Decimal("0"))
        summary = (
            f"Lịch trình {request.duration_days} ngày cho {request.number_of_people} người "
            f"(ngân sách {request.budget:,.0f}₫, dự kiến {total_est:,.0f}₫) dựa trên các địa điểm đã xác thực trong cơ sở dữ liệu."
        )
        return RecommendationOutput(
            provider_used="db-strategy-planner",
            summary=summary,
            proposals=proposals,
        )

    def _validate_ai_json(
        self,
        raw: str,
        candidate_map: dict[UUID, Location],
        request: ConsultationRequest,
    ) -> tuple[str, list[RecommendationItem]]:
        data = json.loads(raw)
        summary = str(data.get("summary") or "")
        raw_proposals = data.get("proposals") or []
        if not isinstance(raw_proposals, list) or not raw_proposals:
            raise ValueError("Empty proposals")

        seen_ids: set[UUID] = set()
        items: list[RecommendationItem] = []
        total_cost = Decimal("0")

        for item in raw_proposals:
            loc_id = UUID(str(item["location_id"]))
            if loc_id not in candidate_map or loc_id in seen_ids:
                raise ValueError("Invalid or duplicate location_id")
            seen_ids.add(loc_id)
            day = int(item["day"])
            if day < 1 or day > request.duration_days:
                raise ValueError("Day out of range")
            est_cost = Decimal(str(item.get("estimated_cost", 0)))
            if est_cost < 0:
                raise ValueError("Negative cost")
            total_cost += est_cost

            start_t = time.fromisoformat(item["start_time"]) if item.get("start_time") else None
            end_t = time.fromisoformat(item["end_time"]) if item.get("end_time") else None
            if start_t and end_t and start_t >= end_t:
                raise ValueError("Invalid visit times")

            loc = candidate_map[loc_id]
            items.append(
                RecommendationItem(
                    location_id=loc.id,
                    location_name=loc.name,
                    location_address=loc.address,
                    day=day,
                    session_period=str(item.get("session_period") or "Sáng"),
                    start_time=start_t,
                    end_time=end_t,
                    estimated_cost=est_cost,
                    transport_note=item.get("transport_note") or request.transport,
                    reason=str(item.get("reason") or loc.short_description or loc.name),
                    score=Decimal(str(min(100, max(0, float(item.get("score", 85)))))),
                )
            )

        if total_cost > request.budget:
            raise ValueError("Total cost exceeds budget")

        for d in range(1, request.duration_days + 1):
            day_visits = sorted(
                (p for p in items if p.day == d and p.start_time and p.end_time),
                key=lambda x: x.start_time,  # type: ignore[arg-type]
            )
            for a, b in zip(day_visits, day_visits[1:]):
                if a.end_time and b.start_time and a.end_time > b.start_time:
                    raise ValueError("Overlapping visits")

        return summary, items

    async def consult(
        self,
        request: ConsultationRequest,
        account: Account | None = None,
    ) -> RecommendationOutput:
        locations = list(
            self.db.scalars(
                select(Location)
                .where(Location.status == "ACTIVE")
                .options(selectinload(Location.categories))
                .limit(100)
            ).all()
        )
        if not locations:
            raise InvalidLocationFilterError("Hiện chưa có địa điểm ACTIVE trong cơ sở dữ liệu")

        ranked = self._rank_candidates(locations, request)[:40]
        candidate_map = {loc.id: loc for loc in ranked}

        provider = select_provider()
        output: RecommendationOutput | None = None

        if provider is not None:
            prompt_payload = {
                "request": request.model_dump(mode="json"),
                "candidates": [
                    {
                        "location_id": str(loc.id),
                        "name": loc.name,
                        "address": loc.address,
                        "district": loc.district,
                        "price_min": float(loc.price_min or 0),
                        "price_max": float(loc.price_max or 0),
                        "opening_time": loc.opening_time.isoformat() if loc.opening_time else None,
                        "closing_time": loc.closing_time.isoformat() if loc.closing_time else None,
                        "categories": [c.name for c in (loc.categories or [])],
                    }
                    for loc in ranked
                ],
            }
            prompt = (
                "Bạn là chuyên gia du lịch Đà Lạt. Chỉ sử dụng các location_id có trong danh sách candidates, "
                "không tự bịa địa điểm. Trả về JSON gồm keys: summary (chuỗi tiếng Việt) và proposals "
                "(mảng {location_id, day, session_period ('Sáng'|'Trưa'|'Chiều'|'Tối'), start_time 'HH:MM', "
                "end_time 'HH:MM', estimated_cost, transport_note, reason, score}). Không trùng địa điểm, "
                "không trùng giờ trong ngày, tổng estimated_cost <= budget.\n"
                + json.dumps(prompt_payload, ensure_ascii=False)
            )
            try:
                raw_json = await provider.complete_json(prompt)
                summary, items = self._validate_ai_json(raw_json, candidate_map, request)
                output = RecommendationOutput(
                    provider_used=provider.name,
                    summary=summary,
                    proposals=items,
                )
            except Exception:
                output = None

        if output is None:
            output = self._build_deterministic_from_db(ranked, request)

        # Persist history when tourist is authenticated
        if account and account.tourist:
            consultation = AIConsultation(
                tourist_id=account.tourist.id,
                question=f"{request.duration_days} ngày, ngân sách {request.budget}₫, sở thích: {', '.join(request.preferences)}",
                response=output.summary,
                model_name=output.provider_used,
                preferences_snapshot=request.model_dump(mode="json"),
            )
            self.db.add(consultation)
            self.db.flush()

            for rank_idx, prop in enumerate(output.proposals, start=1):
                self.db.add(
                    AIProposal(
                        consultation_id=consultation.id,
                        location_id=prop.location_id,
                        reason=prop.reason,
                        score=prop.score,
                        rank=rank_idx,
                        day_number=prop.day,
                        estimated_cost=prop.estimated_cost,
                        start_time=prop.start_time,
                        end_time=prop.end_time,
                        session_period=prop.session_period,
                        is_accepted=False,
                    )
                )
            self.db.flush()
            output.consultation_id = consultation.id

        return output

    def list_history(self, account: Account) -> list[ConsultationHistoryItem]:
        if account.tourist is None:
            raise OwnershipError("hồ sơ khách du lịch")
        rows = self.db.scalars(
            select(AIConsultation)
            .where(AIConsultation.tourist_id == account.tourist.id)
            .options(selectinload(AIConsultation.proposals).selectinload(AIProposal.location))
            .order_by(AIConsultation.created_at.desc())
            .limit(20)
        ).all()
        return [
            ConsultationHistoryItem(
                id=c.id,
                question=c.question,
                response=c.response,
                model_name=c.model_name,
                created_at=c.created_at,
                proposals=[
                    RecommendationItem(
                        location_id=p.location_id,
                        location_name=p.location.name if p.location else "",
                        location_address=p.location.address if p.location else "",
                        day=p.day_number,
                        session_period=p.session_period or "Sáng",
                        start_time=p.start_time,
                        end_time=p.end_time,
                        estimated_cost=p.estimated_cost,
                        reason=p.reason or "",
                        score=p.score or Decimal("80"),
                    )
                    for p in c.proposals
                ],
            )
            for c in rows
        ]
