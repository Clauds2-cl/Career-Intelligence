$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$source = Join-Path $PSScriptRoot "mobile-app\src\components\InstitutionList.tsx"
$target = Join-Path $root "mobile-app\src\components\InstitutionList.tsx"
if (!(Test-Path $source)) { throw "Patch file missing: $source" }
if (!(Test-Path $target)) { throw "Project file missing: $target" }
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
Copy-Item -LiteralPath $target -Destination "$target.backup_lintfix_$stamp"
Copy-Item -LiteralPath $source -Destination $target -Force
Write-Host "InstitutionList.tsx updated. Backup: $target.backup_lintfix_$stamp"
