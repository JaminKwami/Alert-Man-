from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from django.utils import timezone
from django.db.models import Q
from correspondence.models import Correspondence
from correspondence.serializers import CorrespondenceListSerializer
from .models import Reminder


class ReminderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Return upcoming timely items that need attention."""
        user = request.user
        today = timezone.now().date()
        three_days = today + timezone.timedelta(days=3)

        if user.role in ['admin', 'management']:
            base_qs = Correspondence.objects.exclude(is_archived=True)
        else:
            base_qs = Correspondence.objects.exclude(is_archived=True).filter(
                Q(directorate=user.directorate) |
                Q(assignments__assigned_to=user, assignments__is_active=True) |
                Q(created_by=user)
            ).distinct()

        overdue = base_qs.filter(
            due_date__lt=today
        ).exclude(status__in=['completed', 'closed'])

        due_soon = base_qs.filter(
            due_date__range=[today, three_days]
        ).exclude(status__in=['completed', 'closed'])

        meetings = base_qs.filter(
            meeting_date__date__range=[today, three_days]
        )

        return Response({
            'overdue': CorrespondenceListSerializer(
                overdue[:10], many=True, context={'request': request}
            ).data,
            'due_soon': CorrespondenceListSerializer(
                due_soon[:10], many=True, context={'request': request}
            ).data,
            'upcoming_meetings': CorrespondenceListSerializer(
                meetings[:10], many=True, context={'request': request}
            ).data,
            'counts': {
                'overdue': overdue.count(),
                'due_soon': due_soon.count(),
                'upcoming_meetings': meetings.count(),
            }
        })


class SnoozeReminderView(APIView):
    """Create a one-off personal reminder for a correspondence."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            corr = Correspondence.objects.get(pk=pk)
        except Correspondence.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        days = int(request.data.get('days', 1))
        if days < 1 or days > 365:
            return Response({'detail': 'days must be between 1 and 365.'}, status=status.HTTP_400_BAD_REQUEST)

        scheduled_for = timezone.now() + timezone.timedelta(days=days)

        # Remove any existing pending snooze for this user+correspondence to avoid duplicates
        Reminder.objects.filter(
            correspondence=corr,
            trigger_type='stale_pending',
            sent=False,
        ).delete()

        Reminder.objects.create(
            correspondence=corr,
            trigger_type='stale_pending',
            scheduled_for=scheduled_for,
        )

        return Response({
            'detail': f'Reminder set for {days} day{"s" if days != 1 else ""}.',
            'scheduled_for': scheduled_for.isoformat(),
        }, status=status.HTTP_201_CREATED)
