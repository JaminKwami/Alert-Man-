from rest_framework import serializers
from .models import Notification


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
