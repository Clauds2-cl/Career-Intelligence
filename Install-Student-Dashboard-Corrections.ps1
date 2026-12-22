$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$target = Join-Path $root "mobile-app\app\(tabs)\index.tsx"
$source = Join-Path $PSScriptRoot "patchfiles\mobile-app\app\(tabs)\index.tsx"
if (!(Test-Path $target)) { throw "Project file missing: $target" }
if (!(Test-Path $source)) { throw "Patch file missing: $source" }
$targetFull = [IO.Path]::GetFullPath($target)
$sourceFull = [IO.Path]::GetFullPath($source)
if ($targetFull -eq $sourceFull) { throw "Updated file is already in the project. No copy is needed." }
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
Copy-Item -LiteralPath $target -Destination "$target.backup_student_dashboard_$stamp"
Copy-Item -LiteralPath $source -Destination $target -Force
Write-Host "Student dashboard updated. Backup: $target.backup_student_dashboard_$stamp"
