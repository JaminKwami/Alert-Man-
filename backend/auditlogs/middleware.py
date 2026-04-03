class AuditLogMiddleware:
    """Lightweight middleware — actual logging is done via log_action() in views."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        return response
