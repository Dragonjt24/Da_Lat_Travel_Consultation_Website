from typing import Protocol, Sequence
from app.ai.schemas import ConsultationRequest

class RecommendationStrategy(Protocol):
    def rank(self, locations: Sequence[object], request: ConsultationRequest) -> list[object]: ...

class BudgetStrategy:
    def rank(self, locations, request):
        return sorted(locations, key=lambda x: (getattr(x, "price_min", None) or 0))

class PreferenceStrategy:
    def rank(self, locations, request):
        terms = {p.lower() for p in request.preferences}
        def score(x):
            text = f"{getattr(x, 'name', '')} {getattr(x, 'description', '')}".lower()
            return sum(t in text for t in terms)
        return sorted(locations, key=score, reverse=True)

class HybridStrategy:
    def rank(self, locations, request):
        return sorted(PreferenceStrategy().rank(locations, request),
                      key=lambda x: (-(sum(p.lower() in f"{getattr(x,'name','')} {getattr(x,'description','')}".lower() for p in request.preferences)), getattr(x, 'price_min', None) or 0))

def strategy_for(request: ConsultationRequest) -> RecommendationStrategy:
    if request.preferences and request.budget > 0: return HybridStrategy()
    if request.preferences: return PreferenceStrategy()
    return BudgetStrategy()
