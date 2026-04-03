from django.urls import path
from .views import (
    PendingReportView, CompletedReportView, OverdueReportView,
    DirectorateReportView, OfficerReportView, UpcomingReportView,
    ReportSummaryView
)

urlpatterns = [
    path('summary/', ReportSummaryView.as_view(), name='report-summary'),
    path('pending/', PendingReportView.as_view(), name='report-pending'),
    path('completed/', CompletedReportView.as_view(), name='report-completed'),
    path('overdue/', OverdueReportView.as_view(), name='report-overdue'),
    path('by-directorate/', DirectorateReportView.as_view(), name='report-directorate'),
    path('by-officer/', OfficerReportView.as_view(), name='report-officer'),
    path('upcoming/', UpcomingReportView.as_view(), name='report-upcoming'),
]
