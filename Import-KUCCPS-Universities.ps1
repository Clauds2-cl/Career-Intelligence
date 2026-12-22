$root = "C:\Users\CMN\Desktop\Claud"
$csv = Join-Path $root "backend\admissions\data\kuccps_university_programmes_2026_2027.csv"
Set-Location (Join-Path $root "backend")
$py = ".\.venv\Scripts\python.exe"
& $py manage.py import_official_programmes --csv $csv --dry-run
if ($LASTEXITCODE -eq 0) {
    & $py manage.py import_official_programmes --csv $csv
    if ($LASTEXITCODE -eq 0) {
        & $py manage.py shell -c "from admissions.models import InstitutionProgramme; print('KUCCPS university records:', InstitutionProgramme.objects.filter(source_name='KUCCPS Student Portal 2026/2027 programme listing').count())"
    }
}
