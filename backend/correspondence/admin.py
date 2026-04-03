from django.contrib import admin
from .models import Correspondence, Assignment, StatusLog, Attachment


@admin.register(Correspondence)
class CorrespondenceAdmin(admin.ModelAdmin):
    list_display = ['correspondence_id', 'subject', 'sender', 'status', 'priority', 'directorate', 'created_at']
    list_filter = ['status', 'priority', 'correspondence_type', 'directorate']
    search_fields = ['correspondence_id', 'subject', 'sender', 'reference_number']
    readonly_fields = ['id', 'correspondence_id', 'created_at', 'updated_at']
    ordering = ['-created_at']


@admin.register(Assignment)
class AssignmentAdmin(admin.ModelAdmin):
    list_display = ['correspondence', 'assigned_to', 'assigned_by', 'is_active', 'assigned_at']
    list_filter = ['is_active']
    search_fields = ['correspondence__correspondence_id', 'assigned_to__full_name']


@admin.register(StatusLog)
class StatusLogAdmin(admin.ModelAdmin):
    list_display = ['correspondence', 'previous_status', 'new_status', 'changed_by', 'changed_at']
    readonly_fields = ['changed_at']


@admin.register(Attachment)
class AttachmentAdmin(admin.ModelAdmin):
    list_display = ['original_filename', 'correspondence', 'uploaded_by', 'file_size_display', 'uploaded_at']
    readonly_fields = ['uploaded_at']
