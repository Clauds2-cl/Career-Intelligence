$ErrorActionPreference = "Stop"

$root = "C:\Users\CMN\Desktop\Claud"
$patchRoot = Join-Path $PSScriptRoot "patch"
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"

$files = @(
    @{ Source = "backend\admissions\serializers.py"; Target = "backend\admissions\serializers.py" },
    @{ Source = "backend\admissions\management\commands\import_verified_requirements.py"; Target = "backend\admissions\management\commands\import_verified_requirements.py" },
    @{ Source = "mobile-app\src\components\InstitutionList.tsx"; Target = "mobile-app\src\components\InstitutionList.tsx" }
)

foreach ($file in $files) {
    $source = Join-Path $patchRoot $file.Source
    $target = Join-Path $root $file.Target

    if (!(Test-Path -LiteralPath $source)) { throw "Patch file missing: $source" }
    New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null

    $sourceFull = [System.IO.Path]::GetFullPath($source)
    $targetFull = [System.IO.Path]::GetFullPath($target)
    if ($sourceFull -eq $targetFull) { throw "Patch source and project target are identical: $target" }

    if (Test-Path -LiteralPath $target) { Copy-Item -LiteralPath $target -Destination "$target.backup_verified_eligibility_$stamp" }
    Copy-Item -LiteralPath $source -Destination $target -Force
    Write-Host "Updated $($file.Target)"
}

$dataDir = Join-Path $root "backend\admissions\data"
New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
$csvSource = Join-Path $PSScriptRoot "data\verified_admission_requirements.csv"
$csvTarget = Join-Path $dataDir "verified_admission_requirements.csv"
if (!(Test-Path -LiteralPath $csvSource)) { throw "Requirements CSV missing: $csvSource" }
if (Test-Path -LiteralPath $csvTarget) {
    Copy-Item -LiteralPath $csvTarget -Destination "$csvTarget.backup_$stamp"
}
Copy-Item -LiteralPath $csvSource -Destination $csvTarget -Force

$backupDir = Join-Path $root "backups"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
$dbBackup = Join-Path $backupDir "admissions_before_verified_requirements_$stamp.json"

Set-Location (Join-Path $root "backend")
& ".\.venv\Scripts\python.exe" manage.py dumpdata admissions.TVETProgramme admissions.InstitutionProgramme --indent 2 --output $dbBackup
if ($LASTEXITCODE -ne 0) { throw "Admissions database backup failed. No requirements were imported." }

& ".\.venv\Scripts\python.exe" manage.py import_verified_requirements --csv ".\admissions\data\verified_admission_requirements.csv"
if ($LASTEXITCODE -ne 0) { throw "Requirements import failed. Database backup: $dbBackup" }

Write-Host ""
Write-Host "Verified requirements imported. Database backup: $dbBackup"
Write-Host "Now checking mobile lint..."
Set-Location (Join-Path $root "mobile-app")
npm run lint

