import json
from pydantic import ValidationError
from app.ai.schemas import ConsultationRequest, RecommendationOutput
from app.ai.exceptions import AIInvalidResponse, InvalidRecommendation
from app.ai.prompt import build_prompt
from app.ai.strategies import strategy_for
from app.repositories.location import LocationQuery, LocationRepository

class AIConsultationService:
    def __init__(self, locations: LocationRepository): self.locations = locations

    def consult(self, request: ConsultationRequest, provider) -> RecommendationOutput:
        candidates = self.locations.list(LocationQuery(status="ACTIVE", limit=100, include_related=False))
        ranked = strategy_for(request).rank(candidates, request)[:50]
        if not ranked:
            raise InvalidRecommendation("No available locations")
        raw = provider.complete(build_prompt(request, ranked))
        try:
            output = RecommendationOutput.model_validate(json.loads(raw))
        except (ValueError, TypeError, ValidationError) as exc:
            raise AIInvalidResponse("Provider returned invalid JSON or schema") from exc
        ids = {x.id for x in ranked}
        if any(p.location_id not in ids or p.day > request.duration_days for p in output.proposals):
            raise InvalidRecommendation("Recommendation contains invalid location or day")
        if sum(p.estimated_cost for p in output.proposals) > request.budget:
            raise InvalidRecommendation("Recommendation exceeds budget")
        for p in output.proposals:
            if (p.start_time is None) != (p.end_time is None):
                raise InvalidRecommendation("Both visit times are required")
            if p.start_time and p.end_time and p.start_time >= p.end_time:
                raise InvalidRecommendation("Invalid visit time")
        if len({p.location_id for p in output.proposals}) != len(output.proposals):
            raise InvalidRecommendation("Duplicate locations")
        for day in range(1, request.duration_days + 1):
            visits = sorted((p for p in output.proposals if p.day == day and p.start_time), key=lambda p: p.start_time)
            if any(a.end_time > b.start_time for a, b in zip(visits, visits[1:])):
                raise InvalidRecommendation("Overlapping visits")
        return output

    def consult_and_save(self, request, provider, repository, tourist_id):
        output = self.consult(request, provider)
        return repository.save(tourist_id, request, output, getattr(provider, "name", None))
