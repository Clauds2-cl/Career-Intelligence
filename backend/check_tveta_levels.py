from admissions.models import TVETProgramme
from django.db.models import Count

print("=== IMPORTED QUALIFICATION LEVELS ===")
for row in (
    TVETProgramme.objects.values("qualification_level")
    .annotate(total=Count("id"))
    .order_by("qualification_level")
):
    print(f'{row["qualification_level"]}: {row["total"]}')

print("\n=== SAMPLE IMPORTED PROGRAMMES ===")
for p in TVETProgramme.objects.order_by("course_name")[:8]:
    print({
        "code": p.course_code,
        "name": p.course_name,
        "level": p.qualification_level,
        "institution_count": p.institution_count,
        "requirements_status": p.requirements_status,
    })
