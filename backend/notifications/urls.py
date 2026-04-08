from django.urls import path
from .views import (
    NotificationListView, NotificationDetailView,
    MarkReadView, MarkAllReadView, UnreadCountView,
    NotificationDeleteView, ClearAllNotificationsView,
    EmailHealthListView, EmailHealthSummaryView, RunEmailHealthCheckView,
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification-list'),
    path('unread-count/', UnreadCountView.as_view(), name='unread-count'),
    path('mark-all-read/', MarkAllReadView.as_view(), name='mark-all-read'),
    path('clear-read/', ClearAllNotificationsView.as_view(), name='clear-read'),
    path('<uuid:pk>/', NotificationDetailView.as_view(), name='notification-detail'),
    path('<uuid:pk>/read/', MarkReadView.as_view(), name='mark-read'),
    path('<uuid:pk>/delete/', NotificationDeleteView.as_view(), name='notification-delete'),

    # Email Health Monitoring
    path('email-health/', EmailHealthListView.as_view(), name='email-health-list'),
    path('email-health/summary/', EmailHealthSummaryView.as_view(), name='email-health-summary'),
    path('email-health/run-check/', RunEmailHealthCheckView.as_view(), name='run-email-health-check'),
]
