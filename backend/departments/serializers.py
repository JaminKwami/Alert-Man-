from rest_framework import serializers
from .models import Directorate, Division, AlertRecipient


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

    class Meta:
        model = Directorate
        fields = [
            'id', 'name', 'code', 'division', 'division_name',
            'email', 'head', 'head_name',
            'secretary', 'secretary_name', 'description',
            'is_active', 'created_at', 'member_count'
        ]
        read_only_fields = ['id', 'created_at']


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
