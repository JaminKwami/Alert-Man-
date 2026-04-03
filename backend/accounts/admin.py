from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'full_name', 'role', 'directorate', 'is_active', 'date_joined']
    list_filter = ['role', 'is_active', 'directorate']
    search_fields = ['email', 'full_name', 'staff_id']
    ordering = ['full_name']
    readonly_fields = ['date_joined', 'last_login']

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal Info', {'fields': ('full_name', 'staff_id', 'phone', 'avatar')}),
        ('Role & Directorate', {'fields': ('role', 'directorate')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('date_joined', 'last_login')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'full_name', 'role', 'directorate', 'password1', 'password2'),
        }),
    )
