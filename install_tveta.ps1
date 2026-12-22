$ErrorActionPreference = "Stop"
$project = (Get-Location).Path
$backend = Join-Path $project "backend"
$manage = Join-Path $backend "manage.py"

if (!(Test-Path $manage)) { throw "Run this installer from the Claud project root." }
$py = Join-Path $backend ".venv\Scripts\python.exe"
if (!(Test-Path $py)) { throw "Backend virtual environment not found: $py" }

$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$settings = Join-Path $backend "config\settings.py"
$urls = Join-Path $backend "config\urls.py"

Copy-Item $settings "$settings.backup_tveta_$stamp"
Copy-Item $urls "$urls.backup_tveta_$stamp"

$app = Join-Path $backend "admissions"
New-Item -ItemType Directory -Force -Path `
  "$app\management\commands" | Out-Null

$source = Join-Path $PSScriptRoot "backend\admissions"
Copy-Item "$source\*" $app -Recurse -Force

$settingsText = Get-Content $settings -Raw
if ($settingsText -notmatch "'admissions'") {
    $settingsText = $settingsText -replace "('recommendations',)", "`$1`r`n    'admissions.apps.AdmissionsConfig',"
    Set-Content $settings $settingsText -Encoding UTF8
}

$urlsText = Get-Content $urls -Raw
if ($urlsText -notmatch "admissions.urls") {
    if ($urlsText -notmatch "from django.urls import") { throw "Could not safely identify URL imports in config/urls.py." }
    if ($urlsText -notmatch "include") {
        $urlsText = $urlsText -replace "from django.urls import path", "from django.urls import path, include"
    }
    elseif ($urlsText -match "from django.urls import path, include") {
    }
    elseif ($urlsText -match "from django.urls import include, path") {
    }
    else {
        $urlsText = $urlsText -replace "from django.urls import ([^\r\n]+)", "from django.urls import `$1, include"
    }
    $urlsText = $urlsText -replace "urlpatterns\s*=\s*\[", "urlpatterns = [`r`n    path('api/admissions/', include('admissions.urls')), "
    Set-Content $urls $urlsText -Encoding UTF8
}

Push-Location $backend
try {
    & $py manage.py makemigrations admissions
    if ($LASTEXITCODE -ne 0) { throw "makemigrations failed." }
    & $py manage.py migrate
    if ($LASTEXITCODE -ne 0) { throw "migrate failed." }
    & $py manage.py check
    if ($LASTEXITCODE -ne 0) { throw "Django check failed." }
}
finally { Pop-Location }

Write-Host ""
Write-Host "TVETA catalogue API installed."
Write-Host "Backups: $settings.backup_tveta_$stamp and $urls.backup_tveta_$stamp"
Write-Host "Next: .\backend\.venv\Scripts\python.exe .\backend\manage.py import_tveta"
