from .models import AuditLog


def log_action(user, action, obj, description='', request=None):
    """
    Record an audit log entry.
    obj can be any model instance — uses its pk and class name.
    """
    try:
        ip = None
        ua = ''
        if request:
            ip = _get_client_ip(request)
            ua = request.META.get('HTTP_USER_AGENT', '')[:300]

        AuditLog.objects.create(
            user=user,
            action=action,
            object_type=obj.__class__.__name__,
            object_id=str(obj.pk),
            description=description,
            ip_address=ip,
            user_agent=ua,
        )
    except Exception:
        # Never let audit logging break the main flow
        pass


def _get_client_ip(request):
    x_forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded:
        return x_forwarded.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')
