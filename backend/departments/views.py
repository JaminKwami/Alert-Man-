from rest_framework import generics, filters
from django_filters.rest_framework import DjangoFilterBackend
from django.core.mail import send_mail
from django.conf import settings
from .models import Directorate, Division, AlertRecipient, Staff, StaffGroup
from .serializers import DirectorateSerializer, DivisionSerializer, AlertRecipientSerializer, StaffSerializer, StaffGroupSerializer, StaffGroupCreateSerializer
from accounts.permissions import IsAdminOrReadOnly


def _send_directorate_welcome(instance):
    """Send a welcome/registration email to the directorate's group address if set."""
    if not instance.email:
        return
    try:
        division_name = instance.division.name if instance.division else 'N/A'
        body = (
            f'Dear {instance.name},\n\n'
            f'This directorate has been registered on Alert Man.\n\n'
            f'Details:\n'
            f'  Name       : {instance.name}\n'
            f'  Code       : {instance.code or "N/A"}\n'
            f'  Division   : {division_name}\n\n'
            f'Correspondence assigned to this directorate will be sent to this address.\n\n'
            f'Alert Man'
        )
        send_mail(
            subject=f'[Alert Man] Directorate Registered: {instance.name}',
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[instance.email],
            fail_silently=True,
        )
    except Exception:
        pass


class DivisionListCreateView(generics.ListCreateAPIView):
    queryset = Division.objects.select_related('head').all()
    serializer_class = DivisionSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'code']
    ordering_fields = ['name', 'created_at']
    ordering = ['name']


class DivisionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Division.objects.select_related('head').prefetch_related('directorates').all()
    serializer_class = DivisionSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save()


class DirectorateListCreateView(generics.ListCreateAPIView):
    queryset = Directorate.objects.select_related('head', 'secretary', 'division').all()
    serializer_class = DirectorateSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active', 'division']
    search_fields = ['name', 'code']
    ordering_fields = ['name', 'created_at']
    ordering = ['name']

    def perform_create(self, serializer):
        instance = serializer.save()
        _send_directorate_welcome(instance)


class DirectorateDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Directorate.objects.select_related('head', 'secretary', 'division').all()
    serializer_class = DirectorateSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save()


class AlertRecipientListCreateView(generics.ListCreateAPIView):
    serializer_class = AlertRecipientSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active', 'recipient_type', 'linked_directorate']
    search_fields = ['name', 'title', 'email']
    ordering_fields = ['name', 'recipient_type', 'created_at']
    ordering = ['name']

    def get_queryset(self):
        return AlertRecipient.objects.select_related(
            'linked_directorate', 'linked_user'
        ).all()

    def get_permissions(self):
        from rest_framework import permissions
        if self.request.method == 'POST':
            return [IsAdminOrReadOnly()]
        return [permissions.IsAuthenticated()]


class AlertRecipientDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AlertRecipient.objects.select_related('linked_directorate', 'linked_user').all()
    serializer_class = AlertRecipientSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save()


class StaffListCreateView(generics.ListCreateAPIView):
    serializer_class = StaffSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active', 'directorate']
    search_fields = ['full_name', 'email', 'position']
    ordering_fields = ['full_name', 'created_at']
    ordering = ['full_name']

    def get_queryset(self):
        return Staff.objects.select_related('directorate').all()

    def get_permissions(self):
        from rest_framework import permissions
        if self.request.method == 'POST':
            # Only admins and directorate secretaries can create staff
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        # Check if user is admin or secretary of the directorate
        user = self.request.user
        directorate = serializer.validated_data['directorate']
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can add staff.")
        serializer.save()


class StaffDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Staff.objects.select_related('directorate').all()
    serializer_class = StaffSerializer

    def get_permissions(self):
        from rest_framework import permissions
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            # Only admins and directorate secretaries can modify staff
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == instance.directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can modify staff.")
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == instance.directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can delete staff.")
        instance.is_active = False
        instance.save()


class StaffGroupListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active', 'directorate']
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at']
    ordering = ['name']

    def get_queryset(self):
        return StaffGroup.objects.select_related('directorate', 'created_by').prefetch_related('members').all()

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return StaffGroupCreateSerializer
        return StaffGroupSerializer

    def get_permissions(self):
        from rest_framework import permissions
        if self.request.method == 'POST':
            # Only admins and directorate secretaries can create groups
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        # Check if user is admin or secretary of the directorate
        user = self.request.user
        directorate = serializer.validated_data['directorate']
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can create staff groups.")
        serializer.save(created_by=user)


class StaffGroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = StaffGroup.objects.select_related('directorate', 'created_by').prefetch_related('members').all()

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return StaffGroupCreateSerializer
        return StaffGroupSerializer

    def get_permissions(self):
        from rest_framework import permissions
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            # Only admins and directorate secretaries can modify groups
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == instance.directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can modify staff groups.")
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if not (user.is_admin or
                (user.role == 'directorate_secretary' and user.directorate == instance.directorate)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only admins or the directorate secretary can delete staff groups.")
        instance.is_active = False
        instance.save()
