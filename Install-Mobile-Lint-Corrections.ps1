$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$patchRoot = Join-Path $PSScriptRoot "patch"
$files = @(
    "mobile-app\app\(tabs)\readiness.tsx",
    "mobile-app\app\assessment-history.tsx",
    "mobile-app\app\onboarding\academic.tsx",
    "mobile-app\app\onboarding\recommendation.tsx",
    "mobile-app\app\onboarding\skill-gap.tsx"
)
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
foreach ($relative in $files) {
    $source = Join-Path $patchRoot $relative
    $target = Join-Path $root $relative
    if (!(Test-Path -LiteralPath $source)) { throw "Patch file missing: $source" }
    if (!(Test-Path -LiteralPath $target)) { throw "Project file missing: $target" }
    Copy-Item -LiteralPath $target -Destination "$target.backup_lint_$stamp" -Force
    Copy-Item -LiteralPath $source -Destination $target -Force
    Write-Host "Updated $relative"
}
Write-Host "All five files updated. Backups saved beside the originals with suffix .backup_lint_$stamp"
