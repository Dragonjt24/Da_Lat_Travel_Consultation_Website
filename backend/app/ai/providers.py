import os
from typing import Protocol
from app.ai.exceptions import AIProviderUnavailable

class AIProvider(Protocol):
    def complete(self, prompt: str, timeout_seconds: float = 20) -> str: ...

class UnavailableProvider:
    def complete(self, prompt: str, timeout_seconds: float = 20) -> str:
        raise AIProviderUnavailable("AI provider is not configured")

def provider_factory() -> AIProvider:
    # Network adapters are intentionally not enabled without explicit credentials.
    if not os.getenv("OPENAI_API_KEY") and not os.getenv("GEMINI_API_KEY"):
        return UnavailableProvider()
    return UnavailableProvider()
