from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db import models
from accounts.permissions import IsAdminUser
from .models import Notification, EmailHealthCheck
from .serializers import NotificationSerializer, EmailHealthCheckSerializer, EmailHealthSummarySerializer


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        qs = Notification.objects.filter(recipient=self.request.user)
        unread_only = self.request.query_params.get('unread')
        if unread_only:
            qs = qs.filter(is_read=False)
        return qs.select_related('correspondence')


class NotificationDetailView(generics.RetrieveAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)


class MarkReadView(APIView):
    def post(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, recipient=request.user)
        except Notification.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        notif.is_read = True
        notif.read_at = timezone.now()
        notif.save(update_fields=['is_read', 'read_at'])
        return Response({'detail': 'Marked as read.'})


class MarkAllReadView(APIView):
    def post(self, request):
        updated = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).update(is_read=True, read_at=timezone.now())
        return Response({'detail': f'{updated} notifications marked as read.'})


class UnreadCountView(APIView):
    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user, is_read=False
        ).count()
        return Response({'unread_count': count})


class NotificationDeleteView(APIView):
    def delete(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, recipient=request.user)
        except Notification.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        notif.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ClearAllNotificationsView(APIView):
    def post(self, request):
        deleted, _ = Notification.objects.filter(
            recipient=request.user, is_read=True
        ).delete()
        return Response({'detail': f'{deleted} read notifications cleared.'})


# Email Health Monitoring Views
class EmailHealthListView(generics.ListAPIView):
    """View email health check history"""
    serializer_class = EmailHealthCheckSerializer
    permission_classes = [IsAdminUser]
    pagination_class = None

    def get_queryset(self):
        queryset = EmailHealthCheck.objects.all()
        status_filter = self.request.query_params.get('status')
        recipient_type = self.request.query_params.get('recipient_type')
        search = self.request.query_params.get('search')

        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if recipient_type:
            queryset = queryset.filter(recipient_type__icontains=recipient_type)
        if search:
            queryset = queryset.filter(
                models.Q(recipient_email__icontains=search) |
                models.Q(recipient_name__icontains=search)
            )

        return queryset.order_by('-test_sent_at')


class EmailHealthSummaryView(APIView):
    """Get email health summary statistics"""
    permission_classes = [IsAdminUser]

    def get(self, request):
        # Get latest health checks (one per email address)
        latest_checks = EmailHealthCheck.objects.raw('''
            SELECT * FROM email_health_checks eh1
            WHERE test_sent_at = (
                SELECT MAX(test_sent_at)
                FROM email_health_checks eh2
                WHERE eh2.recipient_email = eh1.recipient_email
            )
        ''')

        total_recipients = len(list(latest_checks))
        healthy_recipients = sum(1 for check in latest_checks if check.is_healthy)
        unhealthy_recipients = total_recipients - healthy_recipients
        pending_checks = EmailHealthCheck.objects.filter(status='pending').count()

        last_check = EmailHealthCheck.objects.order_by('-test_sent_at').first()
        last_check_date = last_check.test_sent_at if last_check else None

        health_percentage = (healthy_recipients / total_recipients * 100) if total_recipients > 0 else 0

        data = {
            'total_recipients': total_recipients,
            'healthy_recipients': healthy_recipients,
            'unhealthy_recipients': unhealthy_recipients,
            'pending_checks': pending_checks,
            'last_check_date': last_check_date,
            'health_percentage': round(health_percentage, 1)
        }

        serializer = EmailHealthSummarySerializer(data)
        return Response(serializer.data)


class RunEmailHealthCheckView(APIView):
    """Manually trigger email health check and return results"""
    permission_classes = [IsAdminUser]

    def post(self, request):
        from django.core.mail import send_mail
        from django.conf import settings
        from accounts.models import User
        from departments.models import AlertRecipient
        from .utils import create_notification

        results = {'total': 0, 'successful': 0, 'failed': 0, 'failures': []}

        # Gather all recipients
        recipients = []
        for user in User.objects.filter(is_active=True).exclude(email=''):
            recipients.append((user.email, user.full_name, f'User ({user.role})'))
        for r in AlertRecipient.objects.filter(is_active=True).exclude(email=''):
            recipients.append((r.email, r.name, f'Alert Recipient ({r.recipient_type})'))

        for email, name, recipient_type in recipients:
            results['total'] += 1
            health_check = EmailHealthCheck.objects.create(
                recipient_email=email,
                recipient_name=name,
                recipient_type=recipient_type,
                status=EmailHealthCheck.Status.PENDING,
            )
            try:
                send_mail(
                    subject='[Alert Man] Email Health Check',
                    message=(
                        f'Dear {name},\n\n'
                        'This is an automated email health check from Alert Man.\n'
                        'If you received this email, your address is working correctly.\n\n'
                        'Best regards,\nAlert Man System'
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[email],
                    fail_silently=False,
                )
                health_check.status = EmailHealthCheck.Status.SUCCESS
                health_check.last_successful_at = timezone.now()
                results['successful'] += 1
            except Exception as e:
                health_check.status = EmailHealthCheck.Status.FAILURE
                health_check.error_message = str(e)
                results['failed'] += 1
                results['failures'].append({'email': email, 'name': name, 'error': str(e)})
            health_check.save()

        # Notify admins of failures
        if results['failed'] > 0:
            admins = User.objects.filter(is_active=True, role=User.Role.ADMIN)
            failure_lines = '\n'.join(
                f'- {f["email"]} ({f["name"]}): {f["error"]}'
                for f in results['failures'][:10]
            )
            msg = (
                f'Email delivery failures detected:\n\n{failure_lines}\n\n'
                f'Total failures: {results["failed"]}'
            )
            for admin in admins:
                create_notification(
                    recipient=admin,
                    notification_type='email_failure',
                    title='Email Delivery Issues Detected',
                    message=msg,
                )

        return Response({
            'total': results['total'],
            'successful': results['successful'],
            'failed': results['failed'],
            'failures': results['failures'],
        })
