class IntegrationError(Exception): pass
class ProviderNotConfigured(IntegrationError): pass
class ProviderUnavailable(IntegrationError): pass
