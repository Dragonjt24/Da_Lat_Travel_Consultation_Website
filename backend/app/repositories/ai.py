from uuid import UUID
from sqlalchemy.orm import Session
from app.models import AIConsultation, AIProposal
from app.ai.schemas import ConsultationRequest, RecommendationOutput

class SQLAlchemyAIConsultationRepository:
    def __init__(self, session: Session): self.session = session
    def save(self, tourist_id: UUID, request: ConsultationRequest, output: RecommendationOutput, model_name: str | None = None) -> AIConsultation:
        consultation = AIConsultation(tourist_id=tourist_id, question=request.model_dump_json(), response=output.model_dump_json(), model_name=model_name)
        self.session.add(consultation); self.session.flush()
        for rank, item in enumerate(output.proposals, 1):
            self.session.add(AIProposal(consultation_id=consultation.id, location_id=item.location_id, reason=item.reason, score=item.score, rank=rank))
        self.session.flush(); return consultation
