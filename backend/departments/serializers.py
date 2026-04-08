from rest_framework import serializers
from .models import Directorate, Division, AlertRecipient, Staff, StaffGroup


class DivisionSerializer(serializers.ModelSerializer):
    head_name = serializers.CharField(source='head.full_name', read_only=True)
    directorate_count = serializers.SerializerMethodField()
    member_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Division
        fields = [
            'id', 'name', 'code', 'email', 'head', 'head_name',
            'description', 'is_active', 'created_at',
            'directorate_count', 'member_count'
        ]
        read_only_fields = ['id', 'created_at']

    def get_directorate_count(self, obj):
        return obj.directorates.filter(is_active=True).count()


class DivisionMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Division
        fields = ['id', 'name', 'code', 'email']


class DirectorateSerializer(serializers.ModelSerializer):
    head_name = serializers.CharField(source='head.full_name', read_only=True)
    secretary_name = serializers.CharField(source='secretary.full_name', read_only=True)
    division_name = serializers.CharField(source='division.name', read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    staff_count = serializers.SerializerMethodField()
    group_count = serializers.SerializerMethodField()

    class Meta:
        model = Directorate
        fields = [
            'id', 'name', 'code', 'division', 'division_name',
            'email', 'head', 'head_name',
            'secretary', 'secretary_name', 'description',
            'is_active', 'created_at', 'member_count', 'staff_count', 'group_count'
        ]
        read_only_fields = ['id', 'created_at']

    def get_staff_count(self, obj):
        return obj.staff_members.filter(is_active=True).count()

    def get_group_count(self, obj):
        return obj.staff_groups.filter(is_active=True).count()


class DirectorateMinimalSerializer(serializers.ModelSerializer):
    division_name = serializers.CharField(source='division.name', read_only=True)

    class Meta:
        model = Directorate
        fields = ['id', 'name', 'code', 'division', 'division_name']


class AlertRecipientSerializer(serializers.ModelSerializer):
    linked_directorate_name = serializers.CharField(
        source='linked_directorate.name', read_only=True
    )
    linked_user_name = serializers.CharField(
        source='linked_user.full_name', read_only=True
    )

    class Meta:
        model = AlertRecipient
        fields = [
            'id', 'name', 'title', 'email', 'recipient_type',
            'linked_directorate', 'linked_directorate_name',
            'linked_user', 'linked_user_name',
            'description', 'is_active', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class StaffSerializer(serializers.ModelSerializer):
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)

    class Meta:
        model = Staff
        fields = [
            'id', 'directorate', 'directorate_name', 'full_name', 'email',
            'position', 'phone', 'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class StaffMinimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Staff
        fields = ['id', 'full_name', 'email', 'position']


class StaffGroupSerializer(serializers.ModelSerializer):
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    members = StaffMinimalSerializer(many=True, read_only=True)

    class Meta:
        model = StaffGroup
        fields = [
            'id', 'directorate', 'directorate_name', 'name', 'description',
            'members', 'member_count', 'is_active', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by_name', 'member_count']


class StaffGroupCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StaffGroup
        fields = ['directorate', 'name', 'description', 'members']

    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)
