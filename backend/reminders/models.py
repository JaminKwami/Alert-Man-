from django.db import models
import uuid


class Reminder(models.Model):
    class TriggerType(models.TextChoices):
        DUE_DATE_APPROACHING = 'due_approaching', 'Due Date Approaching'
        DUE_TODAY = 'due_today', 'Due Today'
        MEETING_TOMORROW = 'meeting_tomorrow', 'Meeting Tomorrow'
        MEETING_TODAY = 'meeting_today', 'Meeting Today'
        OVERDUE = 'overdue', 'Overdue'
        STALE_PENDING = 'stale_pending', 'Stale Pending'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence = models.ForeignKey(
        'correspondence.Correspondence',
        on_delete=models.CASCADE,
        related_name='reminders'
    )
    trigger_type = models.CharField(max_length=30, choices=TriggerType.choices)
    scheduled_for = models.DateTimeField()
    sent = models.BooleanField(default=False)
    sent_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'reminders'
        ordering = ['scheduled_for']
        unique_together = ['correspondence', 'trigger_type', 'scheduled_for']

    def __str__(self):
        return f'{self.trigger_type} for {self.correspondence.correspondence_id}'
