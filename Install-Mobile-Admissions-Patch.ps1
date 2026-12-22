$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$files = @(
    "mobile-app\app\services\api.ts",
    "mobile-app\src\components\InstitutionList.tsx",
    "mobile-app\src\components\CourseSearch.tsx"
)
foreach ($relative in $files) {
    $target = Join-Path $root $relative
    if (-not (Test-Path -LiteralPath $target)) { throw "Missing project file: $target" }
    Copy-Item -LiteralPath $target -Destination "$target.backup_admissions_mobile_$stamp"
}
$package = Join-Path $PSScriptRoot "mobile-app"
Copy-Item -Path (Join-Path $package "*") -Destination (Join-Path $root "mobile-app") -Recurse -Force
Set-Location (Join-Path $root "mobile-app")
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw "Mobile TypeScript check failed. Original files are backed up with suffix .backup_admissions_mobile_$stamp" }
Write-Host "Mobile admissions catalogue integration updated. Backend and database were not changed."
