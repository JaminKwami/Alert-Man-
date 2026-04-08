from rest_framework import serializers
from .models import Notification, EmailHealthCheck


class NotificationSerializer(serializers.ModelSerializer):
    correspondence_id = serializers.CharField(
        source='correspondence.correspondence_id', read_only=True
    )
    correspondence_subject = serializers.CharField(
        source='correspondence.subject', read_only=True
    )

    class Meta:
        model = Notification
        fields = [
            'id', 'notification_type', 'title', 'message',
            'correspondence', 'correspondence_id', 'correspondence_subject',
            'is_read', 'read_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at', 'read_at']


class EmailHealthCheckSerializer(serializers.ModelSerializer):
    days_since_last_success = serializers.SerializerMethodField()
    is_healthy = serializers.ReadOnlyField()

    class Meta:
        model = EmailHealthCheck
        fields = [
            'id', 'recipient_email', 'recipient_name', 'recipient_type',
            'status', 'error_message', 'test_sent_at', 'response_received_at',
            'last_successful_at', 'is_healthy', 'days_since_last_success'
        ]
        read_only_fields = ['id', 'test_sent_at']

    def get_days_since_last_success(self, obj):
        if obj.last_successful_at:
            from django.utils import timezone
            delta = timezone.now() - obj.last_successful_at
            return delta.days
        return None


class EmailHealthSummarySerializer(serializers.Serializer):
    total_recipients = serializers.IntegerField()
    healthy_recipients = serializers.IntegerField()
    unhealthy_recipients = serializers.IntegerField()
    pending_checks = serializers.IntegerField()
    last_check_date = serializers.DateTimeField()
    health_percentage = serializers.FloatField()
