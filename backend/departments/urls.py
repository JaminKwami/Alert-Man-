from django.urls import path
from .views import (
    DirectorateListCreateView, DirectorateDetailView,
    DivisionListCreateView, DivisionDetailView,
    AlertRecipientListCreateView, AlertRecipientDetailView,
    StaffListCreateView, StaffDetailView,
    StaffGroupListCreateView, StaffGroupDetailView,
)

urlpatterns = [
    path('divisions/', DivisionListCreateView.as_view(), name='division-list-create'),
    path('divisions/<uuid:pk>/', DivisionDetailView.as_view(), name='division-detail'),
    path('', DirectorateListCreateView.as_view(), name='directorate-list-create'),
    path('<uuid:pk>/', DirectorateDetailView.as_view(), name='directorate-detail'),
    path('alert-recipients/', AlertRecipientListCreateView.as_view(), name='alert-recipient-list-create'),
    path('alert-recipients/<uuid:pk>/', AlertRecipientDetailView.as_view(), name='alert-recipient-detail'),
    path('staff/', StaffListCreateView.as_view(), name='staff-list-create'),
    path('staff/<uuid:pk>/', StaffDetailView.as_view(), name='staff-detail'),
    path('staff-groups/', StaffGroupListCreateView.as_view(), name='staff-group-list-create'),
    path('staff-groups/<uuid:pk>/', StaffGroupDetailView.as_view(), name='staff-group-detail'),
]
