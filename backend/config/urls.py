
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('api/admissions/', include('admissions.urls')), 
    # Django Admin
    path("admin/", admin.site.urls),

    # AI Recommendation APIs
    path("api/recommendations/", include("recommendations.urls")),

    # CV Analysis APIs
    path("api/cv/", include("cv_analysis.urls")),

    # Authentication and Student Account APIs
    path("api/auth/", include("accounts.urls")),
]

