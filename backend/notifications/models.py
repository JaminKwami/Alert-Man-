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
        EMAIL_FAILURE = 'email_failure', 'Email Delivery Failure'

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


class EmailHealthCheck(models.Model):
    class Status(models.TextChoices):
        SUCCESS = 'success', 'Success'
        FAILURE = 'failure', 'Failure'
        PENDING = 'pending', 'Pending'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient_email = models.EmailField()
    recipient_name = models.CharField(max_length=200)
    recipient_type = models.CharField(max_length=50, help_text='User role or Alert Recipient type')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    error_message = models.TextField(blank=True)
    test_sent_at = models.DateTimeField(auto_now_add=True)
    response_received_at = models.DateTimeField(null=True, blank=True)
    last_successful_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'email_health_checks'
        ordering = ['-test_sent_at']
        indexes = [
            models.Index(fields=['recipient_email']),
            models.Index(fields=['status']),
            models.Index(fields=['test_sent_at']),
        ]

    def __str__(self):
        return f'Email check: {self.recipient_email} - {self.status}'

    @property
    def is_healthy(self):
        """Check if this email address is considered healthy"""
        if self.status == self.Status.SUCCESS:
            return True
        # Consider it unhealthy if last successful check was more than 7 days ago
        if self.last_successful_at:
            from django.utils import timezone
            seven_days_ago = timezone.now() - timezone.timedelta(days=7)
            return self.last_successful_at > seven_days_ago
        return False
