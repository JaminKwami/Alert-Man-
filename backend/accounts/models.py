from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
import uuid


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email address is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)
        extra_fields.setdefault('is_active', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Admin'
        REGISTRY_OFFICER = 'registry_officer', 'Registry Officer'
        DIRECTORATE_SECRETARY = 'directorate_secretary', 'Directorate Secretary'
        DIRECTORATE_HEAD = 'directorate_head', 'Directorate Head'
        STAFF = 'staff', 'Staff / Assigned Officer'
        MANAGEMENT = 'management', 'Management / Read-only'

    class StaffGrade(models.TextChoices):
        GENERAL = 'general', 'General Staff'
        SENIOR = 'senior', 'Senior Staff'
        JUNIOR = 'junior', 'Junior Staff'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=200)
    staff_id = models.CharField(max_length=50, blank=True, null=True, unique=True)
    role = models.CharField(max_length=30, choices=Role.choices, default=Role.STAFF)
    staff_grade = models.CharField(
        max_length=20,
        choices=StaffGrade.choices,
        blank=True,
        help_text='Staff classification level used for group notifications (General / Senior / Junior Staff)',
    )
    directorate = models.ForeignKey(
        'departments.Directorate',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='members'
    )
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    objects = UserManager()

    class Meta:
        db_table = 'users'
        ordering = ['full_name']

    def __str__(self):
        return f'{self.full_name} ({self.email})'

    @property
    def initials(self):
        parts = self.full_name.split()
        if len(parts) >= 2:
            return f'{parts[0][0]}{parts[-1][0]}'.upper()
        return self.full_name[:2].upper()

    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN

    @property
    def is_registry_officer(self):
        return self.role == self.Role.REGISTRY_OFFICER

    @property
    def can_register_correspondence(self):
        return self.role in [
            self.Role.ADMIN,
            self.Role.REGISTRY_OFFICER,
            self.Role.DIRECTORATE_SECRETARY
        ]

    @property
    def can_manage_users(self):
        return self.role == self.Role.ADMIN

    @property
    def can_manage_directorates(self):
        return self.role == self.Role.ADMIN
