$ErrorActionPreference = 'Stop'
$root = 'C:\Users\CMN\Desktop\Claud'
$files = @(
    @{ Relative = 'mobile-app\src\components\InstitutionList.tsx'; Source = (Join-Path $PSScriptRoot 'mobile-app\src\components\InstitutionList.tsx') },
    @{ Relative = 'mobile-app\app\(tabs)\index.tsx'; Source = (Join-Path $PSScriptRoot 'mobile-app\app\(tabs)\index.tsx') }
)
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
foreach ($file in $files) {
    $target = Join-Path $root $file.Relative
    if (!(Test-Path -LiteralPath $file.Source)) { throw "Patch file missing: $($file.Source)" }
    if (!(Test-Path -LiteralPath $target)) { throw "Project file missing: $target" }
    $sourceFull = [System.IO.Path]::GetFullPath($file.Source)
    $targetFull = [System.IO.Path]::GetFullPath($target)
    if ($sourceFull -eq $targetFull) { throw "Patch source and target are identical: $target" }
    Copy-Item -LiteralPath $target -Destination "$target.backup_courseui_$stamp" -Force
    Copy-Item -LiteralPath $file.Source -Destination $target -Force
    Write-Host "Updated $($file.Relative)"
}
Write-Host "Backups created with suffix .backup_courseui_$stamp"
