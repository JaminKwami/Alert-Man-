from django.contrib import admin
from .models import Directorate, Division, AlertRecipient


@admin.register(Division)
class DivisionAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'email', 'head', 'is_active']
    search_fields = ['name', 'code']
    list_filter = ['is_active']


@admin.register(Directorate)
class DirectorateAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'division', 'email', 'head', 'secretary', 'is_active']
    search_fields = ['name', 'code']
    list_filter = ['is_active', 'division']


@admin.register(AlertRecipient)
class AlertRecipientAdmin(admin.ModelAdmin):
    list_display = ['name', 'title', 'email', 'recipient_type', 'linked_directorate', 'is_active']
    list_filter = ['recipient_type', 'is_active', 'linked_directorate']
    search_fields = ['name', 'title', 'email']
    autocomplete_fields = ['linked_directorate', 'linked_user']
    fieldsets = (
        (None, {'fields': ('name', 'title', 'email', 'recipient_type', 'is_active')}),
        ('Links (optional)', {'fields': ('linked_directorate', 'linked_user'), 'classes': ('collapse',)}),
        ('Notes', {'fields': ('description',), 'classes': ('collapse',)}),
    )
