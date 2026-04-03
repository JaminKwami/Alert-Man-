from django.urls import path
from .views import ReminderListView, SnoozeReminderView

urlpatterns = [
    path('', ReminderListView.as_view(), name='reminder-list'),
    path('snooze/<uuid:pk>/', SnoozeReminderView.as_view(), name='snooze-reminder'),
]
