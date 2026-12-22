$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$patchRoot = Join-Path $PSScriptRoot "patch"
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"

$targets = @(
    @{ Source = "mobile-app\src\components\InstitutionList.tsx"; Target = "mobile-app\src\components\InstitutionList.tsx" },
    @{ Source = "backend\admissions\data\kuccps_bsc_computer_science_2026_2027.csv"; Target = "backend\admissions\data\kuccps_bsc_computer_science_2026_2027.csv" },
    @{ Source = "backend\admissions\data\kuccps_bsc_computer_science_requirements_2026_2027.csv"; Target = "backend\admissions\data\kuccps_bsc_computer_science_requirements_2026_2027.csv" }
)

foreach ($item in $targets) {
    $source = Join-Path $patchRoot $item.Source
    $target = Join-Path $root $item.Target
    if (!(Test-Path -LiteralPath $source)) { throw "Patch file missing: $source" }
    New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
    if (Test-Path -LiteralPath $target) {
        Copy-Item -LiteralPath $target -Destination "$target.backup_$stamp"
    }
    Copy-Item -LiteralPath $source -Destination $target -Force
    Write-Host "Installed $($item.Target)"
}

Set-Location (Join-Path $root "backend")
$dbBackup = Join-Path $root "backups\before_bsc_computer_science_2026_2027_$stamp.json"
New-Item -ItemType Directory -Path (Split-Path -Parent $dbBackup) -Force | Out-Null
& ".\.venv\Scripts\python.exe" manage.py dumpdata admissions.InstitutionProgramme --indent 2 --output $dbBackup
if ($LASTEXITCODE -ne 0) { throw "Database backup failed; no programme data was imported." }

& ".\.venv\Scripts\python.exe" manage.py import_official_programmes --csv ".\admissions\data\kuccps_bsc_computer_science_2026_2027.csv"
if ($LASTEXITCODE -ne 0) { throw "KUCCPS institution import failed. Database backup: $dbBackup" }

& ".\.venv\Scripts\python.exe" manage.py import_verified_requirements --csv ".\admissions\data\kuccps_bsc_computer_science_requirements_2026_2027.csv"
if ($LASTEXITCODE -ne 0) { throw "KUCCPS requirements import failed. Database backup: $dbBackup" }

Write-Host ""
Write-Host "Imported the complete 25-institution BSc Computer Science list shown by KUCCPS for 2026/2027."
Write-Host "Database backup: $dbBackup"
Write-Host "Now checking mobile lint..."
Set-Location (Join-Path $root "mobile-app")
npm run lint
