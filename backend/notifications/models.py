from django.db import models
import uuid


class Notification(models.Model):
    class Type(models.TextChoices):
        ASSIGNMENT = 'assignment', 'Assignment'
        REASSIGNMENT = 'reassignment', 'Reassignment'
        STATUS_UPDATE = 'status_update', 'Status Update'
        DUE_DATE = 'due_date', 'Due Date Approaching'
        MEETING = 'meeting', 'Meeting Approaching'
        OVERDUE = 'overdue', 'Overdue'
        REMINDER = 'reminder', 'Reminder'
        GENERAL = 'general', 'General'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        'accounts.User',
        on_delete=models.CASCADE,
        related_name='notifications'
    )
    notification_type = models.CharField(max_length=20, choices=Type.choices, default=Type.GENERAL)
    title = models.CharField(max_length=200)
    message = models.TextField()
    correspondence = models.ForeignKey(
        'correspondence.Correspondence',
        on_delete=models.CASCADE,
        null=True, blank=True,
        related_name='notifications'
    )
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f'[{self.notification_type}] {self.title} → {self.recipient.full_name}'
