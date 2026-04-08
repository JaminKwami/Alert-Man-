from django.core.mail import send_mail, EmailMessage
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

    # Also send an email notification
    if recipient.email:
        try:
            body = _build_email_body(message, correspondence)
            _send_email_with_attachments(
                subject=f'[Alert Man] {title}',
                body=body,
                recipient_list=[recipient.email],
                correspondence=correspondence
            )
        except Exception:
            pass  # never block the main request flow

    return notification


def notify_correspondence_recipients(correspondence, actor, notification_type='general',
                                     title=None, message=None):
    """
    Send notifications to all recipients selected for this correspondence.
    Uses the new recipient selection system: individual staff, groups, directorates, and legacy alert recipients.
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

    # Get all recipient emails using the new system
    recipient_emails = correspondence.get_recipient_emails()

    # Send emails to all recipients (staff emails only - no in-app notifications for staff)
    if recipient_emails:
        try:
            body = _build_email_body(message, correspondence)
            _send_email_with_attachments(
                subject=f'[Alert Man] {title}',
                body=body,
                recipient_list=recipient_emails,
                correspondence=correspondence
            )
        except Exception:
            pass

    # Legacy: Send in-app notifications to system users who are recipients
    # (This is for backward compatibility - in the new system, staff don't have user accounts)
    from accounts.models import User
    user_recipients = set()

    # Check if any recipient emails match system users
    for email in recipient_emails:
        try:
            user = User.objects.get(email=email, is_active=True)
            user_recipients.add(user)
        except User.DoesNotExist:
            continue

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

    # Send to division / directorate group email addresses (legacy)
    group_emails = []
    if correspondence.division and correspondence.division.email:
        group_emails.append(correspondence.division.email)
    if correspondence.directorate and correspondence.directorate.email:
        group_emails.append(correspondence.directorate.email)

    if group_emails:
        try:
            body = _build_email_body(message, correspondence)
            _send_email_with_attachments(
                subject=f'[Alert Man] {title}',
                body=body,
                recipient_list=group_emails,
                correspondence=correspondence
            )
        except Exception:
            pass


def _send_email_with_attachments(subject, body, recipient_list, correspondence=None):
    """
    Send email with correspondence attachments if available.
    """
    email = EmailMessage(
        subject=subject,
        body=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=recipient_list,
    )

    # Attach correspondence documents if available
    if correspondence and correspondence.attachments.exists():
        # Attach the first attachment (usually the main letter/document)
        main_attachment = correspondence.attachments.first()
        if main_attachment and main_attachment.file:
            try:
                with main_attachment.file.open('rb') as f:
                    file_content = f.read()
                    email.attach(
                        main_attachment.original_filename,
                        file_content,
                        main_attachment.content_type or 'application/octet-stream'
                    )
            except Exception:
                # If attachment fails, continue without it
                pass

    try:
        email.send(fail_silently=True)
    except Exception:
        pass  # Never block the main request flow
