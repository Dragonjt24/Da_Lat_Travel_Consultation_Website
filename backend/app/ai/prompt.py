import json
from app.ai.schemas import ConsultationRequest

def build_prompt(request: ConsultationRequest, locations: list[object]) -> str:
    candidates = [{"location_id": str(x.id), "name": x.name, "price_min": str(getattr(x, "price_min", "")), "price_max": str(getattr(x, "price_max", "")), "address": getattr(x, "address", "")} for x in locations]
    return "Return JSON with summary and proposals (location_id, day, reason, score, estimated_cost, optional start_time/end_time). Use only candidate IDs.\n" + json.dumps({"request": request.model_dump(mode="json", exclude={"tourist_id"}), "candidates": candidates}, ensure_ascii=False)
