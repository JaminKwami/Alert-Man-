from rest_framework import serializers
from django.conf import settings
from .models import Correspondence, Assignment, StatusLog, Attachment, Comment
from accounts.serializers import UserListSerializer
from accounts.models import User
from departments.serializers import DirectorateMinimalSerializer, DivisionMinimalSerializer, AlertRecipientSerializer
from departments.models import AlertRecipient


class CommentSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)
    author_initials = serializers.CharField(source='author.initials', read_only=True)
    is_own = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ['id', 'body', 'author', 'author_name', 'author_initials', 'is_own', 'created_at', 'updated_at']
        read_only_fields = ['id', 'author', 'author_name', 'author_initials', 'is_own', 'created_at', 'updated_at']

    def get_is_own(self, obj):
        request = self.context.get('request')
        return request and request.user == obj.author


class AttachmentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.full_name', read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Attachment
        fields = [
            'id', 'file', 'file_url', 'original_filename', 'file_size',
            'file_size_display', 'content_type', 'uploaded_by',
            'uploaded_by_name', 'uploaded_at'
        ]
        read_only_fields = ['id', 'file_url', 'file_size_display', 'uploaded_at']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None


class StatusLogSerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source='changed_by.full_name', read_only=True)
    changed_by_initials = serializers.CharField(source='changed_by.initials', read_only=True)

    class Meta:
        model = StatusLog
        fields = [
            'id', 'previous_status', 'new_status',
            'changed_by', 'changed_by_name', 'changed_by_initials',
            'remarks', 'changed_at'
        ]
        read_only_fields = ['id', 'changed_at']


class AssignmentSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.CharField(source='assigned_to.full_name', read_only=True)
    assigned_to_initials = serializers.CharField(source='assigned_to.initials', read_only=True)
    assigned_by_name = serializers.CharField(source='assigned_by.full_name', read_only=True)
    directorate_name = serializers.CharField(source='assigned_to_directorate.name', read_only=True)

    class Meta:
        model = Assignment
        fields = [
            'id', 'assigned_to', 'assigned_to_name', 'assigned_to_initials',
            'assigned_to_directorate', 'directorate_name',
            'assigned_by', 'assigned_by_name',
            'note', 'is_active', 'assigned_at'
        ]
        read_only_fields = ['id', 'assigned_at', 'assigned_by', 'assigned_by_name']


class CorrespondenceListSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    division_name = serializers.CharField(source='division.name', read_only=True)
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)
    current_assignee_name = serializers.SerializerMethodField()
    attachment_count = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Correspondence
        fields = [
            'id', 'correspondence_id', 'subject', 'sender',
            'reference_number', 'correspondence_type', 'priority',
            'status', 'date_received', 'due_date', 'meeting_date', 'venue',
            'division', 'division_name',
            'directorate', 'directorate_name',
            'recipient_groups',
            'created_by', 'created_by_name',
            'current_assignee_name', 'attachment_count',
            'is_overdue', 'is_archived', 'created_at', 'updated_at'
        ]

    def get_current_assignee_name(self, obj):
        assignee = obj.current_assignee
        return assignee.full_name if assignee else None

    def get_attachment_count(self, obj):
        return obj.attachments.count()


class CorrespondenceDetailSerializer(serializers.ModelSerializer):
    created_by_detail = UserListSerializer(source='created_by', read_only=True)
    division_detail = DivisionMinimalSerializer(source='division', read_only=True)
    directorate_detail = DirectorateMinimalSerializer(source='directorate', read_only=True)
    individual_recipients_detail = UserListSerializer(
        source='individual_recipients', many=True, read_only=True
    )
    alert_recipients_detail = AlertRecipientSerializer(
        source='alert_recipients', many=True, read_only=True
    )
    attachments = AttachmentSerializer(many=True, read_only=True)
    status_logs = StatusLogSerializer(many=True, read_only=True)
    assignments = AssignmentSerializer(many=True, read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Correspondence
        fields = [
            'id', 'correspondence_id', 'subject', 'sender',
            'reference_number', 'correspondence_type', 'priority',
            'status', 'date_received', 'due_date', 'meeting_date', 'venue',
            'action_required', 'remarks',
            'division', 'division_detail',
            'directorate', 'directorate_detail',
            'individual_recipients', 'individual_recipients_detail',
            'recipient_groups',
            'alert_recipients', 'alert_recipients_detail',
            'created_by', 'created_by_detail',
            'attachments', 'status_logs', 'assignments',
            'is_overdue', 'is_archived', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'correspondence_id', 'created_by', 'created_at', 'updated_at'
        ]


class CorrespondenceCreateSerializer(serializers.ModelSerializer):
    individual_recipients = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.filter(is_active=True),
        required=False,
    )
    recipient_groups = serializers.ListField(
        child=serializers.ChoiceField(choices=['general', 'senior', 'junior']),
        required=False,
        default=list,
    )
    alert_recipients = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=AlertRecipient.objects.filter(is_active=True),
        required=False,
    )

    class Meta:
        model = Correspondence
        fields = [
            'subject', 'sender', 'reference_number',
            'correspondence_type', 'priority', 'status',
            'date_received', 'due_date', 'meeting_date', 'venue',
            'action_required', 'remarks',
            'division', 'directorate',
            'individual_recipients', 'recipient_groups', 'alert_recipients',
        ]

    def create(self, validated_data):
        recipients = validated_data.pop('individual_recipients', [])
        alert_recipients = validated_data.pop('alert_recipients', [])
        validated_data['created_by'] = self.context['request'].user
        instance = super().create(validated_data)
        if recipients:
            instance.individual_recipients.set(recipients)
        if alert_recipients:
            instance.alert_recipients.set(alert_recipients)
        return instance

    def update(self, instance, validated_data):
        recipients = validated_data.pop('individual_recipients', None)
        alert_recipients = validated_data.pop('alert_recipients', None)
        instance = super().update(instance, validated_data)
        if recipients is not None:
            instance.individual_recipients.set(recipients)
        if alert_recipients is not None:
            instance.alert_recipients.set(alert_recipients)
        return instance


class AssignCorrespondenceSerializer(serializers.Serializer):
    assigned_to = serializers.UUIDField(required=False, allow_null=True)
    assigned_to_directorate = serializers.UUIDField(required=False, allow_null=True)
    note = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if not attrs.get('assigned_to') and not attrs.get('assigned_to_directorate'):
            raise serializers.ValidationError(
                'Either assigned_to (user) or assigned_to_directorate must be provided.'
            )
        return attrs


class UpdateStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Correspondence.Status.choices)
    remarks = serializers.CharField(required=False, allow_blank=True)


class AttachmentUploadSerializer(serializers.Serializer):
    file = serializers.FileField()

    def validate_file(self, value):
        allowed = getattr(settings, 'ALLOWED_ATTACHMENT_TYPES', [])
        if allowed and value.content_type not in allowed:
            raise serializers.ValidationError(
                f'File type not allowed. Allowed types: PDF, images, Word, Excel.'
            )
        max_size = 10 * 1024 * 1024  # 10MB
        if value.size > max_size:
            raise serializers.ValidationError('File size must not exceed 10MB.')
        return value
