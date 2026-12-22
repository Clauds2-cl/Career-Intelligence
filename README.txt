VERIFIED ADMISSION ELIGIBILITY PATCH

What this patch does
1. Adds an importer for programme-specific admission requirements from official sources.
2. Imports verified rules for 15 university programme records, 31 KMTC pre-service programme records, and 12 DPTE institution records (58 records total).
3. Updates the mobile InstitutionList so it shows only institutions for which the student's entered KCSE mean grade and subject grades meet every published minimum requirement.
4. Keeps records without verified programme-specific rules hidden from the eligible list. It does not invent requirements.
5. Does not calculate KUCCPS weighted cluster points. KUCCPS says those are computed using KNEC performance-index data and students should not calculate them themselves.

Important coverage limit
The uploaded catalogue contains 1,700 TVET records. The current TVETA admission standard located during research is published under a file titled HARMONISED-DRAFT-TVETS-17_2025. Because the document is marked draft, this patch does NOT treat its TVET cutoffs as verified. Those TVET records remain not_verified and will not be displayed as confirmed eligible. They need final programme-specific official requirements before they can be filtered reliably.
The patch also does not mark KMTC higher-diploma, upgrading, or short courses as KCSE-eligible because those pathways require prior certificates/diplomas and/or experience. Only 32 matching pre-service records are updated.
University rules are based on the KUCCPS programme pages for the programme codes in the imported catalogue. A student meeting minimum subject and mean-grade requirements is not guaranteed placement; cutoffs and available places remain competitive.

Install
1. Download and extract this ZIP into C:\Users\CMN\Desktop\Claud (or save it in Downloads and extract its contents into that project folder).
2. Run from PowerShell:
   Set-Location "C:\Users\CMN\Desktop\Claud"
   powershell -ExecutionPolicy Bypass -File ".\Install-Verified-Eligibility-Corrections.ps1"

The installer backs up the affected source files and admissions database records before importing.
No migrations are required.

Official sources
KUCCPS degree minimum mean grade and placement rules:
https://institutions-new.kuccps.net/kuccps-opens-application-window-2026-placement-universities-and-colleges
KUCCPS programme pages used:
https://students.kuccps.net/programmes/detail/1003/
https://students.kuccps.net/programmes/detail/1005/
https://students.kuccps.net/programmes/detail/1007/
https://students.kuccps.net/programmes/detail/1010/
https://students.kuccps.net/programmes/detail/1036/
https://students.kuccps.net/programmes/detail/1038/
https://students.kuccps.net/programmes/detail/1065/
https://students.kuccps.net/programmes/detail/1074/
https://students.kuccps.net/programmes/detail/1083/
https://students.kuccps.net/programmes/detail/1085/
https://students.kuccps.net/programmes/detail/1092/
https://students.kuccps.net/programmes/detail/5822/
KUCCPS DPTE:
https://students.kuccps.net/programmes/detail/4991/
KMTC March 2026 pre-service advert:
https://kmtc.ac.ke/phocadownloadpap/academic-docs/PRESERVICE%20ADVERTISEMENT%20MARCH%202026%20%20.pdf
