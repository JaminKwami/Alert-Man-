from django.urls import path
from .views import (
    CorrespondenceListCreateView, CorrespondenceDetailView,
    AssignCorrespondenceView, UpdateStatusView,
    AttachmentUploadView, CalendarEventsView, DashboardStatsView,
    CommentListCreateView, CommentDeleteView,
)

urlpatterns = [
    path('', CorrespondenceListCreateView.as_view(), name='correspondence-list-create'),
    path('dashboard/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('calendar/', CalendarEventsView.as_view(), name='calendar-events'),
    path('<uuid:pk>/', CorrespondenceDetailView.as_view(), name='correspondence-detail'),
    path('<uuid:pk>/assign/', AssignCorrespondenceView.as_view(), name='assign-correspondence'),
    path('<uuid:pk>/status/', UpdateStatusView.as_view(), name='update-status'),
    path('<uuid:pk>/attachments/', AttachmentUploadView.as_view(), name='upload-attachment'),
    path('<uuid:pk>/attachments/<uuid:attachment_id>/', AttachmentUploadView.as_view(), name='delete-attachment'),
    path('<uuid:pk>/comments/', CommentListCreateView.as_view(), name='correspondence-comments'),
    path('<uuid:pk>/comments/<uuid:comment_id>/', CommentDeleteView.as_view(), name='correspondence-comment-delete'),
]
