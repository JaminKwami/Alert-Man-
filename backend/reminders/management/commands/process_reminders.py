from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from correspondence.models import Correspondence
from notifications.utils import create_notification
from reminders.models import Reminder
from accounts.models import User


class Command(BaseCommand):
    help = 'Process due reminders and generate notifications'

    def handle(self, *args, **options):
        today = timezone.now().date()
        now = timezone.now()
        tomorrow = today + timedelta(days=1)
        three_days = today + timedelta(days=3)

        processed = 0

        active_qs = Correspondence.objects.exclude(
            status__in=['completed', 'closed', 'archived']
        ).exclude(is_archived=True).select_related('created_by', 'directorate')

        # 1. Due date approaching (3 days)
        for corr in active_qs.filter(due_date=three_days):
            self._remind_correspondence(corr, 'due_approaching',
                'Due Date Approaching',
                f'{corr.correspondence_id} — {corr.subject} is due in 3 days.')
            processed += 1

        # 2. Due today
        for corr in active_qs.filter(due_date=today):
            self._remind_correspondence(corr, 'due_today',
                'Due Today',
                f'{corr.correspondence_id} — {corr.subject} is due today!')
            processed += 1

        # 3. Overdue
        for corr in active_qs.filter(due_date__lt=today):
            if corr.status != 'overdue':
                corr.status = 'overdue'
                corr.save(update_fields=['status'])
            self._remind_correspondence(corr, 'overdue',
                'Overdue Correspondence',
                f'{corr.correspondence_id} — {corr.subject} is overdue!')
            processed += 1

        # 4. Meeting tomorrow
        for corr in active_qs.filter(meeting_date__date=tomorrow):
            self._remind_correspondence(corr, 'meeting_tomorrow',
                'Meeting Tomorrow',
                f'{corr.correspondence_id} — Meeting for {corr.subject} is scheduled for tomorrow.')
            processed += 1

        # 5. Meeting today
        for corr in active_qs.filter(meeting_date__date=today):
            self._remind_correspondence(corr, 'meeting_today',
                'Meeting Today',
                f'{corr.correspondence_id} — Meeting for {corr.subject} is scheduled today.')
            processed += 1

        # 6. Stale pending (older than 7 days with no status change)
        stale_threshold = now - timedelta(days=7)
        for corr in active_qs.filter(status='pending', created_at__lt=stale_threshold):
            self._remind_correspondence(corr, 'stale_pending',
                'Pending Action Required',
                f'{corr.correspondence_id} — {corr.subject} has been pending for over 7 days.')
            processed += 1

        self.stdout.write(
            self.style.SUCCESS(f'Processed {processed} reminder(s).')
        )

    def _remind_correspondence(self, corr, trigger_type, title, message):
        """Notify the creator and current active assignee."""
        notify_users = set()
        if corr.created_by:
            notify_users.add(corr.created_by)

        active_assignment = corr.assignments.filter(is_active=True).first()
        if active_assignment and active_assignment.assigned_to:
            notify_users.add(active_assignment.assigned_to)

        for user in notify_users:
            create_notification(
                recipient=user,
                notification_type='reminder',
                title=title,
                message=message,
                correspondence=corr
            )
