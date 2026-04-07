from rest_framework import generics, status, filters, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Q, Count
import django_filters

from .models import Correspondence, Assignment, StatusLog, Attachment, Comment
from .serializers import (
    CorrespondenceListSerializer, CorrespondenceDetailSerializer,
    CorrespondenceCreateSerializer, AssignCorrespondenceSerializer,
    UpdateStatusSerializer, AttachmentUploadSerializer, AttachmentSerializer,
    CommentSerializer,
)
from accounts.permissions import IsAdminOrRegistryOfficer
from accounts.models import User
from departments.models import Directorate
from notifications.utils import create_notification, notify_correspondence_recipients
from auditlogs.utils import log_action


class CorrespondenceFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name='status')
    priority = django_filters.CharFilter(field_name='priority')
    correspondence_type = django_filters.CharFilter(field_name='correspondence_type')
    directorate = django_filters.UUIDFilter(field_name='directorate')
    assigned_to = django_filters.UUIDFilter(field_name='assignments__assigned_to', distinct=True)
    date_from = django_filters.DateFilter(field_name='date_received', lookup_expr='gte')
    date_to = django_filters.DateFilter(field_name='date_received', lookup_expr='lte')
    due_from = django_filters.DateFilter(field_name='due_date', lookup_expr='gte')
    due_to = django_filters.DateFilter(field_name='due_date', lookup_expr='lte')
    overdue = django_filters.BooleanFilter(method='filter_overdue')
    upcoming = django_filters.BooleanFilter(method='filter_upcoming')
    is_archived = django_filters.BooleanFilter(field_name='is_archived')

    def filter_overdue(self, queryset, name, value):
        if value:
            return queryset.filter(
                due_date__lt=timezone.now().date()
            ).exclude(status__in=['completed', 'closed'])
        return queryset

    def filter_upcoming(self, queryset, name, value):
        if value:
            today = timezone.now().date()
            week_later = today + timezone.timedelta(days=7)
            return queryset.filter(
                Q(due_date__range=[today, week_later]) |
                Q(meeting_date__date__range=[today, week_later])
            )
        return queryset

    class Meta:
        model = Correspondence
        fields = ['status', 'priority', 'correspondence_type', 'directorate']


class CorrespondenceListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = CorrespondenceFilter
    search_fields = [
        'subject', 'sender', 'reference_number', 'correspondence_id',
        'assignments__assigned_to__full_name'
    ]
    ordering_fields = ['created_at', 'date_received', 'due_date', 'priority', 'status']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        qs = Correspondence.objects.select_related(
            'created_by', 'division', 'directorate'
        ).prefetch_related('assignments', 'attachments', 'individual_recipients')

        # Management and Admin see all (before special filters)
        if user.role not in ['admin', 'management']:
            qs = qs.filter(
                Q(directorate=user.directorate) |
                Q(assignments__assigned_to=user, assignments__is_active=True) |
                Q(created_by=user)
            ).distinct()

        # mine=true or assigned_to=me — filter to items assigned to the current user
        mine = self.request.query_params.get('mine')
        assigned_to_param = self.request.query_params.get('assigned_to')
        if mine == 'true' or assigned_to_param == 'me':
            qs = qs.filter(
                assignments__assigned_to=user, assignments__is_active=True
            ).distinct()

        return qs

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CorrespondenceCreateSerializer
        return CorrespondenceListSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminOrRegistryOfficer()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(self.request.user, 'create', instance, 'Correspondence created')
        notify_correspondence_recipients(instance, actor=self.request.user)


class CorrespondenceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CorrespondenceDetailSerializer

    def get_queryset(self):
        return Correspondence.objects.select_related(
            'created_by', 'division', 'directorate'
        ).prefetch_related(
            'attachments__uploaded_by',
            'status_logs__changed_by',
            'assignments__assigned_to',
            'assignments__assigned_to_directorate',
            'assignments__assigned_by',
            'individual_recipients',
        )

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return CorrespondenceCreateSerializer
        return CorrespondenceDetailSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [IsAdminOrRegistryOfficer()]
        return [permissions.IsAuthenticated()]

    def perform_update(self, serializer):
        instance = serializer.save()
        log_action(self.request.user, 'update', instance, 'Correspondence updated')

    def destroy(self, request, *args, **kwargs):
        # Archive instead of hard delete
        instance = self.get_object()
        instance.is_archived = True
        instance.save()
        log_action(request.user, 'archive', instance, 'Correspondence archived')
        return Response({'detail': 'Correspondence archived.'}, status=status.HTTP_200_OK)


class AssignCorrespondenceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = AssignCorrespondenceSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data

        # Deactivate existing active assignments
        Assignment.objects.filter(correspondence=corr, is_active=True).update(is_active=False)

        assigned_to = None
        assigned_to_dir = None

        if data.get('assigned_to'):
            try:
                assigned_to = User.objects.get(pk=data['assigned_to'])
            except User.DoesNotExist:
                return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        if data.get('assigned_to_directorate'):
            try:
                assigned_to_dir = Directorate.objects.get(pk=data['assigned_to_directorate'])
            except Directorate.DoesNotExist:
                return Response({'detail': 'Directorate not found.'}, status=status.HTTP_404_NOT_FOUND)

        assignment = Assignment.objects.create(
            correspondence=corr,
            assigned_to=assigned_to,
            assigned_to_directorate=assigned_to_dir,
            assigned_by=request.user,
            note=data.get('note', ''),
        )

        # Notify assignee
        if assigned_to:
            create_notification(
                recipient=assigned_to,
                notification_type='assignment',
                title='New Correspondence Assigned',
                message=f'You have been assigned: {corr.subject} ({corr.correspondence_id})',
                correspondence=corr
            )

        log_action(request.user, 'assign', corr, f'Assigned to {assigned_to or assigned_to_dir}')

        from .serializers import AssignmentSerializer
        return Response(AssignmentSerializer(assignment).data, status=status.HTTP_201_CREATED)


class UpdateStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = UpdateStatusSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        previous_status = corr.status
        new_status = serializer.validated_data['status']
        remarks = serializer.validated_data.get('remarks', '')

        StatusLog.objects.create(
            correspondence=corr,
            previous_status=previous_status,
            new_status=new_status,
            changed_by=request.user,
            remarks=remarks
        )

        corr.status = new_status
        corr.save(update_fields=['status', 'updated_at'])

        log_action(request.user, 'status_change', corr,
                   f'Status changed: {previous_status} → {new_status}')

        # Notify creator and current assignee
        notify_users = set()
        if corr.created_by and corr.created_by != request.user:
            notify_users.add(corr.created_by)
        current_assignee = corr.current_assignee
        if current_assignee and current_assignee != request.user:
            notify_users.add(current_assignee)

        for user in notify_users:
            create_notification(
                recipient=user,
                notification_type='status_update',
                title='Correspondence Status Updated',
                message=f'{corr.correspondence_id} status changed to {new_status}.',
                correspondence=corr
            )

        return Response({'status': new_status, 'detail': 'Status updated successfully.'})


class AttachmentUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = AttachmentUploadSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        uploaded_file = serializer.validated_data['file']
        attachment = Attachment.objects.create(
            correspondence=corr,
            file=uploaded_file,
            original_filename=uploaded_file.name,
            file_size=uploaded_file.size,
            content_type=uploaded_file.content_type,
            uploaded_by=request.user
        )

        return Response(
            AttachmentSerializer(attachment, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )

    def delete(self, request, pk, attachment_id):
        try:
            attachment = Attachment.objects.get(pk=attachment_id, correspondence_id=pk)
        except Attachment.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        if attachment.uploaded_by != request.user and request.user.role not in ['admin', 'registry_officer']:
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        attachment.file.delete(save=False)
        attachment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CalendarEventsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        qs = Correspondence.objects.select_related(
            'directorate', 'created_by'
        ).prefetch_related('assignments').exclude(is_archived=True)

        # Non-admin/management users only see correspondence relevant to them
        if user.role not in ['admin', 'management']:
            qs = qs.filter(
                Q(directorate=user.directorate) |
                Q(assignments__assigned_to=user, assignments__is_active=True) |
                Q(created_by=user)
            ).distinct()

        # Filter to the requested date range (frontend sends start_date / end_date)
        if start_date and end_date:
            qs = qs.filter(
                Q(due_date__range=[start_date, end_date]) |
                Q(meeting_date__date__range=[start_date, end_date])
            )

        priority = request.query_params.get('priority')
        if priority:
            qs = qs.filter(priority=priority)

        events = []
        for corr in qs:
            directorate_name = corr.directorate.name if corr.directorate else None
            if corr.due_date:
                events.append({
                    'id': str(corr.id),
                    'correspondence_id': corr.correspondence_id,
                    'subject': corr.subject,
                    'date': corr.due_date.isoformat(),
                    'event_type': 'due_date',
                    'priority': corr.priority,
                    'status': corr.status,
                    'directorate': directorate_name,
                })
            if corr.meeting_date:
                events.append({
                    'id': str(corr.id),
                    'correspondence_id': corr.correspondence_id,
                    'subject': corr.subject,
                    'date': corr.meeting_date.date().isoformat(),
                    'datetime': corr.meeting_date.isoformat(),
                    'event_type': 'meeting',
                    'priority': corr.priority,
                    'status': corr.status,
                    'directorate': directorate_name,
                })

        return Response(events)


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.now().date()
        week_end = today + timezone.timedelta(days=7)

        if user.role in ['admin', 'management']:
            base_qs = Correspondence.objects.exclude(is_archived=True)
        else:
            base_qs = Correspondence.objects.exclude(is_archived=True).filter(
                Q(directorate=user.directorate) |
                Q(assignments__assigned_to=user, assignments__is_active=True) |
                Q(created_by=user)
            ).distinct()

        stats = {
            'total': base_qs.count(),
            'pending': base_qs.filter(status='pending').count(),
            'in_progress': base_qs.filter(status='in_progress').count(),
            'completed': base_qs.filter(status='completed').count(),
            'overdue': base_qs.filter(
                due_date__lt=today
            ).exclude(status__in=['completed', 'closed']).count(),
            'due_this_week': base_qs.filter(
                due_date__range=[today, week_end]
            ).exclude(status__in=['completed', 'closed']).count(),
            'upcoming_meetings': base_qs.filter(
                meeting_date__date__range=[today, week_end]
            ).count(),
            'my_assignments': Correspondence.objects.filter(
                assignments__assigned_to=user,
                assignments__is_active=True
            ).exclude(status__in=['completed', 'closed']).count(),
        }

        if user.role in ['admin', 'management']:
            from departments.models import Directorate as Dept
            dept_stats = []
            for dept in Dept.objects.filter(is_active=True):
                dept_qs = base_qs.filter(directorate=dept)
                dept_stats.append({
                    'directorate': dept.name,
                    'total': dept_qs.count(),
                    'pending': dept_qs.filter(status='pending').count(),
                    'overdue': dept_qs.filter(
                        due_date__lt=today
                    ).exclude(status__in=['completed', 'closed']).count(),
                })
            stats['directorate_stats'] = dept_stats

        recent = base_qs.order_by('-created_at')[:5]
        stats['recent'] = CorrespondenceListSerializer(
            recent, many=True, context={'request': request}
        ).data

        return Response(stats)


class CommentListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        comments = corr.comments.select_related('author').all()
        return Response(CommentSerializer(comments, many=True, context={'request': request}).data)

    def post(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        body = request.data.get('body', '').strip()
        if not body:
            return Response({'detail': 'Comment body is required.'}, status=status.HTTP_400_BAD_REQUEST)

        comment = Comment.objects.create(
            correspondence=corr,
            author=request.user,
            body=body,
        )
        log_action(request.user, 'comment', corr, f'Comment added')

        # Notify creator and assignee about the new comment
        notify_users = set()
        if corr.created_by and corr.created_by != request.user:
            notify_users.add(corr.created_by)
        current_assignee = corr.current_assignee
        if current_assignee and current_assignee != request.user:
            notify_users.add(current_assignee)
        for user in notify_users:
            create_notification(
                recipient=user,
                notification_type='general',
                title=f'New comment on {corr.correspondence_id}',
                message=f'{request.user.full_name} commented: {body[:100]}',
                correspondence=corr,
            )

        return Response(
            CommentSerializer(comment, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class CommentDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk, comment_id):
        try:
            comment = Comment.objects.get(pk=comment_id, correspondence_id=pk)
        except Comment.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        if comment.author != request.user and request.user.role not in ['admin']:
            return Response({'detail': 'You cannot delete this comment.'}, status=status.HTTP_403_FORBIDDEN)

        comment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

