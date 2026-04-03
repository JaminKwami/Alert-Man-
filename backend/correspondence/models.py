from django.db import models
from django.utils import timezone
import uuid
import os


def attachment_upload_path(instance, filename):
    ext = filename.split('.')[-1]
    return f'attachments/{instance.correspondence.id}/{uuid.uuid4()}.{ext}'


class Correspondence(models.Model):
    class Type(models.TextChoices):
        LETTER = 'letter', 'Letter'
        MEMO = 'memo', 'Memo'
        MEETING_NOTICE = 'meeting_notice', 'Meeting Notice'
        REQUEST = 'request', 'Request'
        INVITATION = 'invitation', 'Invitation'
        INTERNAL = 'internal', 'Internal Communication'
        OTHER = 'other', 'Other'

    class Priority(models.TextChoices):
        LOW = 'low', 'Low'
        NORMAL = 'normal', 'Normal'
        HIGH = 'high', 'High'
        URGENT = 'urgent', 'Urgent'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        SEEN = 'seen', 'Seen'
        IN_PROGRESS = 'in_progress', 'In Progress'
        FORWARDED = 'forwarded', 'Forwarded'
        AWAITING_RESPONSE = 'awaiting_response', 'Awaiting Response'
        RESPONDED = 'responded', 'Responded'
        COMPLETED = 'completed', 'Completed'
        OVERDUE = 'overdue', 'Overdue'
        CLOSED = 'closed', 'Closed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence_id = models.CharField(max_length=30, unique=True, blank=True)
    subject = models.CharField(max_length=500)
    sender = models.CharField(max_length=300)
    reference_number = models.CharField(max_length=100, blank=True)
    correspondence_type = models.CharField(max_length=30, choices=Type.choices, default=Type.LETTER)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.NORMAL)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)

    date_received = models.DateField()
    due_date = models.DateField(null=True, blank=True)
    meeting_date = models.DateTimeField(null=True, blank=True)
    venue = models.CharField(max_length=300, blank=True)

    action_required = models.TextField(blank=True)
    remarks = models.TextField(blank=True)

    division = models.ForeignKey(
        'departments.Division',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='correspondence'
    )
    directorate = models.ForeignKey(
        'departments.Directorate',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='correspondence'
    )
    individual_recipients = models.ManyToManyField(
        'accounts.User',
        blank=True,
        related_name='recipient_correspondence',
    )
    recipient_groups = models.JSONField(
        default=list,
        blank=True,
        help_text='Staff grade groups to notify: ["general"], ["senior"], ["junior"] or any combination',
    )
    alert_recipients = models.ManyToManyField(
        'departments.AlertRecipient',
        blank=True,
        related_name='correspondence',
    )

    created_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_correspondence'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    is_archived = models.BooleanField(default=False)

    class Meta:
        db_table = 'correspondence'
        ordering = ['-created_at']
        verbose_name = 'Correspondence'
        verbose_name_plural = 'Correspondence'

    def __str__(self):
        return f'{self.correspondence_id} — {self.subject}'

    def save(self, *args, **kwargs):
        if not self.correspondence_id:
            self.correspondence_id = self._generate_id()
        super().save(*args, **kwargs)

    def _generate_id(self):
        import datetime
        year = datetime.date.today().year
        count = Correspondence.objects.filter(
            created_at__year=year
        ).count() + 1
        return f'AM-{year}-{count:04d}'

    @property
    def is_overdue(self):
        if self.due_date and self.status not in [self.Status.COMPLETED, self.Status.CLOSED]:
            return self.due_date < timezone.now().date()
        return False

    @property
    def current_assignee(self):
        assignment = self.assignments.filter(is_active=True).first()
        return assignment.assigned_to if assignment else None


class Assignment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence = models.ForeignKey(
        Correspondence,
        on_delete=models.CASCADE,
        related_name='assignments'
    )
    assigned_to = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='assignments'
    )
    assigned_to_directorate = models.ForeignKey(
        'departments.Directorate',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assignments'
    )
    assigned_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='made_assignments'
    )
    note = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'assignments'
        ordering = ['-assigned_at']

    def __str__(self):
        return f'{self.correspondence.correspondence_id} → {self.assigned_to}'


class StatusLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence = models.ForeignKey(
        Correspondence,
        on_delete=models.CASCADE,
        related_name='status_logs'
    )
    previous_status = models.CharField(max_length=20, blank=True)
    new_status = models.CharField(max_length=20)
    changed_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='status_changes'
    )
    remarks = models.TextField(blank=True)
    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'status_logs'
        ordering = ['-changed_at']

    def __str__(self):
        return f'{self.correspondence.correspondence_id}: {self.previous_status} → {self.new_status}'


class Attachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence = models.ForeignKey(
        Correspondence,
        on_delete=models.CASCADE,
        related_name='attachments'
    )
    file = models.FileField(upload_to=attachment_upload_path)
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveIntegerField(default=0)
    content_type = models.CharField(max_length=100, blank=True)
    uploaded_by = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='uploaded_attachments'
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'attachments'
        ordering = ['-uploaded_at']

    def __str__(self):
        return self.original_filename

    @property
    def file_size_display(self):
        if self.file_size < 1024:
            return f'{self.file_size} B'
        elif self.file_size < 1024 * 1024:
            return f'{self.file_size / 1024:.1f} KB'
        return f'{self.file_size / (1024 * 1024):.1f} MB'


class Comment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    correspondence = models.ForeignKey(
        Correspondence,
        on_delete=models.CASCADE,
        related_name='comments',
    )
    author = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True,
        related_name='correspondence_comments',
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'correspondence_comments'
        ordering = ['created_at']

    def __str__(self):
        return f'Comment by {self.author} on {self.correspondence.correspondence_id}'

