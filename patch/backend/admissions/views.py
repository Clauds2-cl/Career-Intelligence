from django.db.models import Q
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import InstitutionProgramme, TVETProgramme
from .serializers import InstitutionProgrammeSerializer, TVETProgrammeSerializer


@api_view(["GET"])
def programme_list(request):
    search = request.query_params.get("search", "").strip()
    level = request.query_params.get("level", "").strip()
    sector = request.query_params.get("sector", "").strip().lower()
    tvet = TVETProgramme.objects.all()
    other = InstitutionProgramme.objects.all()
    if search:
        tvet = tvet.filter(
            Q(course_name__icontains=search) |
            Q(course_code__icontains=search) |
            Q(examining_body__icontains=search)
        )
        other = other.filter(
            Q(programme_name__icontains=search) |
            Q(programme_code__icontains=search) |
            Q(institutions__icontains=search)
        )
    if level:
        tvet = tvet.filter(qualification_level__icontains=level)
        other = other.filter(qualification_level__icontains=level)
    if sector:
        if sector == "tvet":
            other = other.none()
        else:
            tvet = tvet.none()
            other = other.filter(sector=sector)

    rows = [
        *TVETProgrammeSerializer(tvet, many=True).data,
        *InstitutionProgrammeSerializer(other, many=True).data,
    ]
    rows.sort(key=lambda item: (item.get("course_name") or "").casefold())
    try:
        page = max(int(request.query_params.get("page", "1")), 1)
        page_size = min(max(int(request.query_params.get("page_size", "25")), 1), 100)
    except (TypeError, ValueError):
        return Response({"error": "page and page_size must be integers."}, status=400)
    total = len(rows)
    start = (page - 1) * page_size
    return Response({
        "count": total,
        "page": page,
        "page_size": page_size,
        "source": "TVETA plus additional officially sourced records entered by administrators",
        "results": rows[start:start + page_size],
    })


@api_view(["GET"])
def programme_detail(request, course_code):
    try:
        programme = TVETProgramme.objects.get(course_code__iexact=course_code)
        return Response(TVETProgrammeSerializer(programme).data)
    except TVETProgramme.DoesNotExist:
        pass
    try:
        programme = InstitutionProgramme.objects.get(programme_code__iexact=course_code)
    except InstitutionProgramme.DoesNotExist:
        return Response({"error": "Programme not found."}, status=status.HTTP_404_NOT_FOUND)
    return Response(InstitutionProgrammeSerializer(programme).data)
