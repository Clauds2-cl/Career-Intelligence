from rest_framework import serializers
from .models import InstitutionProgramme, TVETProgramme


class TVETProgrammeSerializer(serializers.ModelSerializer):
    eligibility_status = serializers.SerializerMethodField()
    sector = serializers.SerializerMethodField()
    programme_code = serializers.CharField(source="course_code", read_only=True)
    programme_name = serializers.CharField(source="course_name", read_only=True)

    class Meta:
        model = TVETProgramme
        fields = [
            "course_code", "course_name", "programme_code", "programme_name",
            "qualification_level", "examining_body", "institution_count",
            "institutions", "source_url", "source_name", "verified_at",
            "admission_requirements", "requirements_status", "eligibility_status",
            "sector",
        ]

    def get_eligibility_status(self, obj):
        if obj.requirements_status == "verified" and obj.admission_requirements.get("requirement_scope") == "full":
            return "verified"
        return "not_verified"

    def get_sector(self, obj):
        return "tvet"


class InstitutionProgrammeSerializer(serializers.ModelSerializer):
    course_code = serializers.CharField(source="programme_code", read_only=True)
    course_name = serializers.CharField(source="programme_name", read_only=True)
    eligibility_status = serializers.SerializerMethodField()
    examining_body = serializers.SerializerMethodField()

    class Meta:
        model = InstitutionProgramme
        fields = [
            "course_code", "course_name", "programme_code", "programme_name",
            "qualification_level", "examining_body", "institution_count",
            "institutions", "source_url", "source_name", "verified_at",
            "admission_requirements", "requirements_status", "eligibility_status",
            "sector",
        ]

    def get_eligibility_status(self, obj):
        if obj.requirements_status == "verified" and obj.admission_requirements.get("requirement_scope") == "full":
            return "verified"
        return "not_verified"

    def get_examining_body(self, obj):
        return ""
