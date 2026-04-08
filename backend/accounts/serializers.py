from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from .models import User


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['full_name'] = user.full_name
        token['email'] = user.email
        token['role'] = user.role
        token['directorate_id'] = str(user.directorate_id) if user.directorate_id else None
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        # Only allow admins and directorate secretaries to log in
        if user.role not in ['admin', 'directorate_secretary']:
            raise serializers.ValidationError({
                'detail': 'Access denied. Only administrators and directorate secretaries can access this system.'
            })

        data['user'] = {
            'id': str(user.id),
            'email': user.email,
            'full_name': user.full_name,
            'role': user.role,
            'staff_id': user.staff_id,
            'directorate': {
                'id': str(user.directorate.id),
                'name': user.directorate.name,
            } if user.directorate else None,
            'initials': user.initials,
            'avatar': user.avatar.url if user.avatar else None,
        }
        return data


class UserListSerializer(serializers.ModelSerializer):
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'staff_id', 'role',
            'directorate', 'directorate_name', 'phone', 'is_active',
            'date_joined', 'initials', 'avatar'
        ]
        read_only_fields = ['id', 'date_joined', 'initials']


class UserDetailSerializer(serializers.ModelSerializer):
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'staff_id', 'role', 'staff_grade',
            'directorate', 'directorate_name', 'phone', 'is_active',
            'date_joined', 'last_login', 'initials', 'avatar'
        ]
        read_only_fields = ['id', 'date_joined', 'last_login', 'initials']


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])

    class Meta:
        model = User
        fields = [
            'email', 'full_name', 'staff_id', 'role', 'directorate', 'phone', 'password',
        ]

    def validate_role(self, value):
        allowed_roles = ['admin', 'directorate_secretary']
        if value not in allowed_roles:
            raise serializers.ValidationError('Only admin and directorate secretary accounts can be created.')
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'full_name', 'staff_id', 'role', 'directorate',
            'phone', 'is_active', 'avatar'
        ]

    def validate_role(self, value):
        allowed_roles = ['admin', 'directorate_secretary']
        if value not in allowed_roles:
            raise serializers.ValidationError('Role can only be set to admin or directorate secretary.')
        return value


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    confirm_new_password = serializers.CharField(required=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_new_password']:
            raise serializers.ValidationError({'confirm_new_password': 'Passwords do not match.'})
        return attrs

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value


class ProfileSerializer(serializers.ModelSerializer):
    directorate_name = serializers.CharField(source='directorate.name', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'staff_id', 'role',
            'directorate', 'directorate_name', 'phone', 'avatar',
            'date_joined', 'last_login', 'initials'
        ]
        read_only_fields = ['id', 'email', 'role', 'date_joined', 'last_login', 'initials']
