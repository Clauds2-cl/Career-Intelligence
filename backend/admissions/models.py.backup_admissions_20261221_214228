from django.db import models

class TVETProgramme(models.Model):
    course_code = models.CharField(max_length=40, unique=True, db_index=True)
    course_name = models.CharField(max_length=255, db_index=True)
    qualification_level = models.CharField(max_length=80, blank=True)
    examining_body = models.CharField(max_length=255, blank=True)
    institution_count = models.PositiveIntegerField(default=0)
    institutions = models.JSONField(default=list, blank=True)
    source_url = models.URLField(max_length=1000)
    source_name = models.CharField(max_length=80, default="TVETA")
    verified_at = models.DateTimeField()
    admission_requirements = models.JSONField(default=dict, blank=True)
    requirements_status = models.CharField(max_length=24, default="not_verified")

    class Meta:
        ordering = ["course_name", "qualification_level", "course_code"]
        indexes = [models.Index(fields=["course_name", "qualification_level"])]

    def __str__(self):
        return f"{self.course_name} ({self.course_code})"

class InstitutionProgramme(models.Model):
    """Verified non-TVETA programme records entered from an official source."""
    SECTOR_CHOICES = [
        ("university", "University"),
        ("medical", "Medical training"),
        ("teacher_training", "Teacher training"),
        ("college", "College / other"),
    ]
    programme_code = models.CharField(max_length=80, unique=True, db_index=True)
    programme_name = models.CharField(max_length=255, db_index=True)
    qualification_level = models.CharField(max_length=100, blank=True)
    sector = models.CharField(max_length=32, choices=SECTOR_CHOICES, db_index=True)
    institution_count = models.PositiveIntegerField(default=0)
    institutions = models.JSONField(default=list, blank=True)
    source_url = models.URLField(max_length=1000)
    source_name = models.CharField(max_length=120)
    verified_at = models.DateTimeField(auto_now=True)
    admission_requirements = models.JSONField(default=dict, blank=True)
    requirements_status = models.CharField(max_length=24, default="not_verified")

    class Meta:
        ordering = ["programme_name", "sector", "programme_code"]
        indexes = [models.Index(fields=["programme_name", "sector"])]

    def __str__(self):
        return f"{self.programme_name} ({self.sector})"

