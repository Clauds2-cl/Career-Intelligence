import csv
import json
from pathlib import Path
from urllib.parse import urlparse

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from admissions.models import InstitutionProgramme, TVETProgramme

ALLOWED_HOSTS = ("kuccps.net", "kuccps.ac.ke", "kmtc.ac.ke", "education.go.ke", "tveta.go.ke", "knqa.go.ke")


class Command(BaseCommand):
    help = "Import admission requirements verified against official programme sources."

    def add_arguments(self, parser):
        parser.add_argument("--csv", required=True, help="CSV file with programme_code, sector, and requirements JSON.")

    def handle(self, *args, **options):
        path = Path(options["csv"]).expanduser().resolve()
        if not path.is_file():
            raise CommandError(f"Requirements CSV not found: {path}")

        rows = []
        seen = set()
        with path.open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            required = {"programme_code", "sector", "requirements_status", "source_name", "source_url", "admission_requirements_json"}
            missing = required - set(reader.fieldnames or [])
            if missing:
                raise CommandError("Missing columns: " + ", ".join(sorted(missing)))

            for line, row in enumerate(reader, start=2):
                code = (row.get("programme_code") or "").strip()
                sector = (row.get("sector") or "").strip().lower()
                if not code or sector not in {"university", "medical", "teacher_training", "college", "tvet"}:
                    raise CommandError(f"Line {line}: invalid programme code or sector.")
                if code in seen:
                    raise CommandError(f"Line {line}: duplicate programme code {code}.")
                seen.add(code)

                source_url = (row.get("source_url") or "").strip()
                parsed = urlparse(source_url)
                host = (parsed.hostname or "").lower()
                if parsed.scheme != "https" or not any(host == domain or host.endswith("." + domain) for domain in ALLOWED_HOSTS):
                    raise CommandError(f"Line {line}: source URL is not an approved official HTTPS domain.")
                try:
                    requirements = json.loads(row.get("admission_requirements_json") or "{}")
                except json.JSONDecodeError as exc:
                    raise CommandError(f"Line {line}: invalid requirements JSON: {exc}")
                if not isinstance(requirements, dict) or requirements.get("requirement_scope") != "full":
                    raise CommandError(f"Line {line}: only complete, structured requirements can be marked verified.")
                if not requirements.get("minimum_mean_grade") or not isinstance(requirements.get("subject_rules"), list):
                    raise CommandError(f"Line {line}: missing minimum mean grade or subject rules.")

                rows.append({
                    "programme_code": code,
                    "sector": sector,
                    "requirements_status": "verified",
                    "source_name": (row.get("source_name") or "").strip(),
                    "source_url": source_url,
                    "admission_requirements": requirements,
                })

        updated = 0
        missing_codes = []
        with transaction.atomic():
            for row in rows:
                if row["sector"] == "tvet":
                    obj = TVETProgramme.objects.filter(course_code__iexact=row["programme_code"]).first()
                else:
                    obj = InstitutionProgramme.objects.filter(
                        programme_code__iexact=row["programme_code"],
                        sector=row["sector"],
                    ).first()
                if obj is None:
                    missing_codes.append(row["programme_code"])
                    continue
                obj.admission_requirements = row["admission_requirements"]
                obj.requirements_status = "verified"
                obj.source_name = row["source_name"]
                obj.source_url = row["source_url"]
                obj.save(update_fields=["admission_requirements", "requirements_status", "source_name", "source_url"])
                updated += 1

        self.stdout.write(self.style.SUCCESS(f"Verified requirements imported for {updated} programme records."))
        if missing_codes:
            self.stdout.write(self.style.WARNING("Codes not found and skipped: " + ", ".join(missing_codes)))
        self.stdout.write("All other programme records remain not_verified and will not be presented as eligible.")

