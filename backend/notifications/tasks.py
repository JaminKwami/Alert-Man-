from celery import shared_task
from django.core.management import call_command
from django.conf import settings


@shared_task
def run_email_health_check():
    """
    Periodic task to check email delivery health for all recipients.
    Runs the check_email_health management command.
    """
    if not settings.EMAIL_HOST_USER:
        # Skip if email is not configured
        return "Email not configured, skipping health check"

    try:
        call_command('check_email_health', notify_admins=True)
        return "Email health check completed successfully"
    except Exception as e:
        return f"Email health check failed: {str(e)}"