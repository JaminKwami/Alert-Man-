from django.urls import path
from .views import (
    NotificationListView, NotificationDetailView,
    MarkReadView, MarkAllReadView, UnreadCountView,
    NotificationDeleteView, ClearAllNotificationsView,
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification-list'),
    path('unread-count/', UnreadCountView.as_view(), name='unread-count'),
    path('mark-all-read/', MarkAllReadView.as_view(), name='mark-all-read'),
    path('clear-read/', ClearAllNotificationsView.as_view(), name='clear-read'),
    path('<uuid:pk>/', NotificationDetailView.as_view(), name='notification-detail'),
    path('<uuid:pk>/read/', MarkReadView.as_view(), name='mark-read'),
    path('<uuid:pk>/delete/', NotificationDeleteView.as_view(), name='notification-delete'),
]
