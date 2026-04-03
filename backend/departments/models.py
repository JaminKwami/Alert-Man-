from django.db import models
import uuid


class Division(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    code = models.CharField(max_length=20, blank=True, null=True, unique=True)
    email = models.EmailField(blank=True, help_text='Group email address for division-wide alerts')
    head = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='headed_divisions'
    )
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'divisions'
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def member_count(self):
        from accounts.models import User
        return User.objects.filter(directorate__division=self, is_active=True).count()


class Directorate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    code = models.CharField(max_length=20, blank=True, null=True, unique=True)
    division = models.ForeignKey(
        Division,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='directorates'
    )
    email = models.EmailField(blank=True, help_text='Group email address for directorate-wide alerts')
    head = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='headed_directorates'
    )
    secretary = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='secretarial_directorates'
    )
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'directorates'
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def member_count(self):
        return self.members.filter(is_active=True).count()


class AlertRecipient(models.Model):
    """
    Admin-managed catalog of named entities (individuals or groups) with email
    addresses. Users pick entries from this list when creating correspondence;
    alert emails are then sent to every selected recipient automatically.
    """

    class RecipientType(models.TextChoices):
        INDIVIDUAL = 'individual', 'Individual'
        DIRECTORATE = 'directorate', 'Directorate / Group'
        EXTERNAL = 'external', 'External Party'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, help_text='Display name, e.g. "Director of ICT"')
    title = models.CharField(max_length=200, blank=True, help_text='Position or group title')
    email = models.EmailField(help_text='Email address alerts will be sent to')
    recipient_type = models.CharField(
        max_length=20, choices=RecipientType.choices, default=RecipientType.INDIVIDUAL
    )
    # Optional links to existing records (for reference / auto-population)
    linked_directorate = models.ForeignKey(
        Directorate,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='alert_recipients',
        help_text='Link to a directorate record (optional)'
    )
    linked_user = models.ForeignKey(
        'accounts.User',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='alert_recipient_entries',
        help_text='Link to a system user account (optional)'
    )
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'alert_recipients'
        ordering = ['name']

    def __str__(self):
        return f'{self.name} <{self.email}>'
