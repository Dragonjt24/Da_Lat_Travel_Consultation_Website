import json
from types import SimpleNamespace
from uuid import uuid4
import pytest
from app.ai.schemas import ConsultationRequest
from app.ai.strategies import HybridStrategy, strategy_for
from app.ai.prompt import build_prompt
from app.ai.exceptions import AIInvalidResponse, InvalidRecommendation
from app.services.ai_consultation import AIConsultationService

def loc(price=10, name="Lake"):
    return SimpleNamespace(id=uuid4(), name=name, description="nature", price_min=price, price_max=20, address="DL")

def req(**kw): return ConsultationRequest(budget=100, duration_days=2, number_of_people=2, **kw)

def test_strategy_and_prompt():
    r=req(preferences=["nature"]); assert isinstance(strategy_for(r), HybridStrategy)
    p=build_prompt(r, [loc()]); assert str(r) and "location_id" in p and "OPENAI_API_KEY" not in p

def test_invalid_location_rejected():
    places=[loc()]
    class Repo:
        def list(self, q): return places
    class Provider:
        def complete(self, prompt): return json.dumps({"proposals":[{"location_id":str(uuid4()),"day":1,"reason":"x","score":80,"estimated_cost":1}]})
    with pytest.raises(InvalidRecommendation): AIConsultationService(Repo()).consult(req(), Provider())

def test_invalid_json_rejected():
    class Repo:
        def list(self, q): return [loc()]
    class Provider:
        def complete(self, prompt): return "not-json"
    with pytest.raises(AIInvalidResponse): AIConsultationService(Repo()).consult(req(), Provider())

def test_prompt_excludes_identity():
    identity = uuid4()
    assert str(identity) not in build_prompt(req(tourist_id=identity), [loc()])

@pytest.mark.parametrize("case", ["duplicate", "overlap", "partial_time"])
def test_invalid_visits(case):
    places = [loc(), loc()]
    items = [{"location_id": str(p.id), "day": 1, "reason": "Visit", "score": 80,
              "estimated_cost": 10, "start_time": "09:00", "end_time": "10:00"} for p in places]
    if case == "duplicate": items[1]["location_id"] = items[0]["location_id"]
    if case == "partial_time": items[0].pop("end_time")
    repo = SimpleNamespace(list=lambda query: places)
    provider = SimpleNamespace(complete=lambda prompt: json.dumps({"proposals": items}))
    with pytest.raises(InvalidRecommendation):
        AIConsultationService(repo).consult(req(), provider)

def test_provider_timeout_preserved():
    from app.ai.exceptions import AIProviderTimeout
    def complete(prompt): raise AIProviderTimeout("Timeout")
    with pytest.raises(AIProviderTimeout):
        AIConsultationService(SimpleNamespace(list=lambda query: [loc()])).consult(req(), SimpleNamespace(complete=complete))
