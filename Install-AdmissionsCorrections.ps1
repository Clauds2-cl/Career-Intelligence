$ErrorActionPreference = "Stop"
$root = "C:\Users\CMN\Desktop\Claud"
$package = Join-Path $PSScriptRoot "patch"
Set-Location $root
$targets = @("backend\admissions\models.py","backend\admissions\serializers.py","backend\admissions\views.py","backend\admissions\admin.py","backend\admissions\urls.py","mobile-app\app\services\api.ts","mobile-app\src\components\CourseSearch.tsx")
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
foreach ($rel in $targets) { $src = Join-Path $root $rel; if (Test-Path $src) { Copy-Item $src "$src.backup_admissions_$stamp" -Force } }
foreach ($rel in @("backend\admissions\models.py","backend\admissions\serializers.py","backend\admissions\views.py","backend\admissions\admin.py","backend\admissions\urls.py")) { Copy-Item (Join-Path $package $rel) (Join-Path $root $rel) -Force }
$apiPath = Join-Path $root "mobile-app\app\services\api.ts"
$api = [System.IO.File]::ReadAllText($apiPath)
$api = $api.Replace("    eligibility_status: string;`r`n}", "    eligibility_status: string;`r`n    sector?: string;`r`n}")
$api = $api.Replace("    eligibility_status: string;`n}", "    eligibility_status: string;`n    sector?: string;`n}")
[System.IO.File]::WriteAllText($apiPath, $api, [System.Text.UTF8Encoding]::new($false))
$coursePath = Join-Path $root "mobile-app\src\components\CourseSearch.tsx"
$course = [System.IO.File]::ReadAllText($coursePath)
$course = $course.Replace("Find a TVET course", "Find an institution programme")
$course = $course.Replace("Search official imported TVETA programme records and see", "Search verified programme records and see")
$course = $course.Replace("the institutions approved for each programme.", "the institutions listed for each programme.")
$course = $course.Replace("Source: TVETA official approved TVET courses directory", "Sources: TVETA and additional official records entered by administrators")
$course = $course.Replace("Unable to load TVETA programmes.", "Unable to load programme records.")
$course = $course.Replace("No TVETA programme records match this search.", "No programme records match this search.")
$course = $course.Replace("TVETA listing confirms programme approval and listed institutions.", "A source listing confirms only the information recorded for that programme.")
[System.IO.File]::WriteAllText($coursePath, $course, [System.Text.UTF8Encoding]::new($false))
Write-Host "Files updated. Backups use suffix: .backup_admissions_$stamp"
Set-Location (Join-Path $root "backend")
& .\.venv\Scripts\python.exe manage.py makemigrations admissions
if ($LASTEXITCODE -ne 0) { Write-Host "Migration generation failed. Stop here."; return }
& .\.venv\Scripts\python.exe manage.py migrate
if ($LASTEXITCODE -ne 0) { Write-Host "Migration failed. Stop here."; return }
& .\.venv\Scripts\python.exe manage.py check
if ($LASTEXITCODE -ne 0) { Write-Host "Backend check failed."; return }
Set-Location (Join-Path $root "mobile-app")
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { Write-Host "Mobile TypeScript check failed."; return }
Set-Location (Join-Path $root "admin-dashboard")
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Admin dashboard build failed."; return }
Write-Host "Admissions catalogue code installed and checks passed."
Write-Host "University, KMTC and teacher-training data are not fabricated or auto-imported; enter verified records through Django admin."

