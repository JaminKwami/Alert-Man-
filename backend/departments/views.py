from rest_framework import generics, filters
from django_filters.rest_framework import DjangoFilterBackend
from django.core.mail import send_mail
from django.conf import settings
from .models import Directorate, Division, AlertRecipient
from .serializers import DirectorateSerializer, DivisionSerializer, AlertRecipientSerializer
from accounts.permissions import IsAdminOrReadOnly


def _send_directorate_welcome(instance):
    """Send a welcome/registration email to the directorate's group address if set."""
    if not instance.email:
        return
    if not getattr(settings, 'EMAIL_HOST_USER', ''):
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
