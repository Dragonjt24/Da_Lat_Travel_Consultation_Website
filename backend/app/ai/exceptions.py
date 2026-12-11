class AIError(Exception): pass
class AIProviderUnavailable(AIError): pass
class AIProviderTimeout(AIError): pass
class AIProviderRateLimited(AIError): pass
class AIInvalidResponse(AIError): pass
class InvalidRecommendation(AIError): pass
