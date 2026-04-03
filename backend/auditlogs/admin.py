from django.contrib import admin
from .models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ['user', 'action', 'object_type', 'object_id', 'created_at']
    list_filter = ['action', 'object_type']
    search_fields = ['user__full_name', 'description', 'object_id']
    readonly_fields = ['id', 'created_at']
