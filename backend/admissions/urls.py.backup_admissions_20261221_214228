from django.urls import path
from .views import programme_list, programme_detail

urlpatterns = [
    path("programmes/", programme_list, name="admissions-programmes"),
    path("programmes/<str:course_code>/", programme_detail, name="admissions-programme-detail"),
]
