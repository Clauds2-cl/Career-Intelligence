$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$csv = Join-Path $root "backend\admissions\data\kuccps_teacher_training_programmes.csv"
Set-Location (Join-Path $root "backend")
$py = ".\.venv\Scripts\python.exe"
& $py manage.py import_official_programmes --csv $csv --dry-run
if ($LASTEXITCODE -ne 0) { throw "Teacher-training dry-run failed. No import was attempted." }
& $py manage.py import_official_programmes --csv $csv
if ($LASTEXITCODE -ne 0) { throw "Teacher-training import failed." }
& $py manage.py shell -c "from admissions.models import InstitutionProgramme; print('KUCCPS teacher-training records:', InstitutionProgramme.objects.filter(source_name='KUCCPS DPTE programme list (2024 official code list)').count()); print('Total additional programmes:', InstitutionProgramme.objects.count())"
if ($LASTEXITCODE -ne 0) { throw "Verification command failed." }
