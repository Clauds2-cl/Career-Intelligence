from django.contrib import admin
from .models import InstitutionProgramme, TVETProgramme


@admin.register(TVETProgramme)
class TVETProgrammeAdmin(admin.ModelAdmin):
    list_display = ("course_name", "course_code", "qualification_level", "examining_body", "institution_count", "requirements_status", "verified_at")
    search_fields = ("course_name", "course_code", "examining_body")
    list_filter = ("qualification_level", "requirements_status")
    readonly_fields = ("verified_at",)


@admin.register(InstitutionProgramme)
class InstitutionProgrammeAdmin(admin.ModelAdmin):
    list_display = ("programme_name", "programme_code", "sector", "qualification_level", "institution_count", "requirements_status", "verified_at")
    search_fields = ("programme_name", "programme_code", "source_name")
    list_filter = ("sector", "qualification_level", "requirements_status")
    readonly_fields = ("verified_at",)
