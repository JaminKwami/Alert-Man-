from django.core.mail import send_mail, send_mass_mail
from django.conf import settings
from .models import Notification


def create_notification(recipient, notification_type, title, message, correspondence=None):
    """
    Creates an in-app notification and sends an email to the recipient.
    Safe to call anywhere — email failures never raise exceptions.
    """
    if not recipient or not recipient.is_active:
        return None

    # Always persist the in-app notification
    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        correspondence=correspondence,
    )

    # Also send an email if SMTP credentials are configured
    if recipient.email and getattr(settings, 'EMAIL_HOST_USER', ''):
        try:
            body = _build_email_body(message, correspondence)
            send_mail(
                subject=f'[Alert Man] {title}',
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[recipient.email],
                fail_silently=True,
            )
        except Exception:
            pass  # never block the main request flow

    return notification


def notify_correspondence_recipients(correspondence, actor, notification_type='general',
                                     title=None, message=None):
    """
    Fan-out notifications to all relevant parties for a piece of correspondence:
      - All active members of the targeted division's directorates
      - All active members of the targeted directorate
      - All individually named recipients
      - Group email addresses for the division and directorate
    The actor (user who triggered the action) is excluded from in-app notifications.
    """
    if title is None:
        title = f'New Correspondence: {correspondence.subject}'
    if message is None:
        message = (
            f'Correspondence {correspondence.correspondence_id} has been registered.\n'
            f'Subject: {correspondence.subject}'
        )
        if correspondence.venue:
            message += f'\nVenue: {correspondence.venue}'
        if correspondence.meeting_date:
            message += f'\nMeeting Date: {correspondence.meeting_date.strftime("%d %b %Y %H:%M")}'

    from accounts.models import User

    user_recipients = set()

    # Division → all members of its directorates
    if correspondence.division_id:
        from departments.models import Directorate
        dir_ids = Directorate.objects.filter(
            division_id=correspondence.division_id, is_active=True
        ).values_list('id', flat=True)
        for u in User.objects.filter(directorate_id__in=dir_ids, is_active=True):
            user_recipients.add(u)

    # Directorate members
    if correspondence.directorate_id:
        for u in User.objects.filter(directorate_id=correspondence.directorate_id, is_active=True):
            user_recipients.add(u)

    # Individually named recipients
    for u in correspondence.individual_recipients.filter(is_active=True):
        user_recipients.add(u)

    # Staff grade group recipients
    # recipient_groups is a list like ["general"], ["senior", "junior"], etc.
    # Each group resolves to all active users with that staff_grade.
    # If a directorate is set, recipients are scoped to that directorate; otherwise org-wide.
    if correspondence.recipient_groups:
        group_qs = User.objects.filter(
            staff_grade__in=correspondence.recipient_groups,
            is_active=True,
        )
        if correspondence.directorate_id:
            group_qs = group_qs.filter(directorate_id=correspondence.directorate_id)
        for u in group_qs:
            user_recipients.add(u)

    # Send in-app + individual email to each user (excluding the actor)
    for user in user_recipients:
        if actor and user.pk == actor.pk:
            continue
        create_notification(
            recipient=user,
            notification_type=notification_type,
            title=title,
            message=message,
            correspondence=correspondence,
        )

    # Send to division / directorate group email addresses
    group_emails = []
    if correspondence.division and correspondence.division.email:
        group_emails.append(correspondence.division.email)
    if correspondence.directorate and correspondence.directorate.email:
        group_emails.append(correspondence.directorate.email)

    if group_emails and getattr(settings, 'EMAIL_HOST_USER', ''):
        try:
            body = _build_email_body(message, correspondence)
            send_mail(
                subject=f'[Alert Man] {title}',
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=group_emails,
                fail_silently=True,
            )
        except Exception:
            pass

    # Pre-configured alert recipients (email only — no in-app notification)
    alert_recipient_emails = list(
        correspondence.alert_recipients.filter(is_active=True).values_list('email', flat=True)
    )
    if alert_recipient_emails and getattr(settings, 'EMAIL_HOST_USER', ''):
        try:
            body = _build_email_body(message, correspondence)
            send_mail(
                subject=f'[Alert Man] {title}',
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=alert_recipient_emails,
                fail_silently=True,
            )
        except Exception:
            pass


def _build_email_body(message, correspondence):
    body = message
    if correspondence:
        body += (
            f'\n\n---'
            f'\nCorrespondence ID : {correspondence.correspondence_id}'
            f'\nSubject           : {correspondence.subject}'
        )
        if correspondence.venue:
            body += f'\nVenue             : {correspondence.venue}'
        if correspondence.meeting_date:
            body += f'\nMeeting Date      : {correspondence.meeting_date.strftime("%d %b %Y %H:%M")}'
        if correspondence.due_date:
            body += f'\nDue Date          : {correspondence.due_date}'
        body += '\n\nLog in to Alert Man to view the full details.'
    return body
