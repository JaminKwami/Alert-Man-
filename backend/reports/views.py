from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from django.utils import timezone
from django.db.models import Q, Count
from correspondence.models import Correspondence, Assignment
from correspondence.serializers import CorrespondenceListSerializer
from accounts.models import User
from departments.models import Directorate


class PendingReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = self._base_qs(request).filter(status='pending')
        return Response({
            'count': qs.count(),
            'items': CorrespondenceListSerializer(qs[:50], many=True,
                                                  context={'request': request}).data
        })


class CompletedReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = self._base_qs(request).filter(status__in=['completed', 'closed'])
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        if date_from:
            qs = qs.filter(updated_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(updated_at__date__lte=date_to)
        return Response({
            'count': qs.count(),
            'items': CorrespondenceListSerializer(qs[:50], many=True,
                                                  context={'request': request}).data
        })


class OverdueReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        qs = self._base_qs(request).filter(
            due_date__lt=today
        ).exclude(status__in=['completed', 'closed'])
        return Response({
            'count': qs.count(),
            'items': CorrespondenceListSerializer(qs[:50], many=True,
                                                  context={'request': request}).data
        })


class DirectorateReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        directorates = Directorate.objects.filter(is_active=True)
        result = []
        for dir in directorates:
            qs = Correspondence.objects.filter(directorate=dir).exclude(is_archived=True)
            result.append({
                'directorate': dir.name,
                'directorate_id': str(dir.id),
                'total': qs.count(),
                'pending': qs.filter(status='pending').count(),
                'in_progress': qs.filter(status='in_progress').count(),
                'completed': qs.filter(status__in=['completed', 'closed']).count(),
                'overdue': qs.filter(
                    due_date__lt=today
                ).exclude(status__in=['completed', 'closed']).count(),
            })
        return Response(result)


class OfficerReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        users = User.objects.filter(is_active=True).exclude(role='management')
        result = []
        for user in users:
            qs = Correspondence.objects.filter(
                assignments__assigned_to=user,
                assignments__is_active=True
            ).distinct()
            result.append({
                'user': user.full_name,
                'user_id': str(user.id),
                'email': user.email,
                'directorate': user.directorate.name if user.directorate else None,
                'total_assigned': qs.count(),
                'pending': qs.filter(status='pending').count(),
                'completed': qs.filter(status__in=['completed', 'closed']).count(),
                'overdue': qs.filter(
                    due_date__lt=today
                ).exclude(status__in=['completed', 'closed']).count(),
            })
        return Response(result)


class UpcomingReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        week_end = today + timezone.timedelta(days=7)
        qs = self._base_qs(request).filter(
            Q(due_date__range=[today, week_end]) |
            Q(meeting_date__date__range=[today, week_end])
        ).exclude(status__in=['completed', 'closed'])
        return Response({
            'count': qs.count(),
            'items': CorrespondenceListSerializer(qs[:50], many=True,
                                                  context={'request': request}).data
        })


class ReportSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        qs = self._base_qs(request)
        by_status = dict(
            qs.values_list('status').annotate(count=Count('id')).order_by()
        )
        by_priority = dict(
            qs.values_list('priority').annotate(count=Count('id')).order_by()
        )
        by_type = dict(
            qs.values_list('correspondence_type').annotate(count=Count('id')).order_by()
        )
        return Response({
            'by_status': by_status,
            'by_priority': by_priority,
            'by_type': by_type,
            'total': qs.count(),
            'overdue': qs.filter(
                due_date__lt=today
            ).exclude(status__in=['completed', 'closed']).count(),
        })

    def _base_qs(self, request):
        user = request.user
        qs = Correspondence.objects.exclude(is_archived=True)
        if user.role not in ['admin', 'management']:
            qs = qs.filter(
                Q(directorate=user.directorate) |
                Q(assignments__assigned_to=user, assignments__is_active=True) |
                Q(created_by=user)
            ).distinct()
        return qs


# Attach _base_qs to all views
def _base_qs(self, request):
    from correspondence.models import Correspondence
    user = request.user
    qs = Correspondence.objects.exclude(is_archived=True)
    if user.role not in ['admin', 'management']:
        qs = qs.filter(
            Q(directorate=user.directorate) |
            Q(assignments__assigned_to=user, assignments__is_active=True) |
            Q(created_by=user)
        ).distinct()
    return qs


PendingReportView._base_qs = _base_qs
CompletedReportView._base_qs = _base_qs
OverdueReportView._base_qs = _base_qs
UpcomingReportView._base_qs = _base_qs
