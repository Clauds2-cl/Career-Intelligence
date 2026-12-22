import csv
import json
from pathlib import Path
from urllib.parse import urlparse

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from admissions.models import InstitutionProgramme

ALLOWED_HOSTS = ("kmtc.ac.ke", "kuccps.net", "kuccps.ac.ke", "tveta.go.ke", "knqa.go.ke", "education.go.ke")
REQUIRED = ("programme_code", "programme_name", "qualification_level", "sector", "institution_name", "source_name", "source_url")
VALID_SECTORS = {"university", "medical", "teacher_training", "college"}


class Command(BaseCommand):
    help = "Import institution/programme rows from a CSV backed by official Kenyan education sources."

    def add_arguments(self, parser):
        parser.add_argument("--csv", required=True, help="CSV file path")
        parser.add_argument("--dry-run", action="store_true", help="Validate and report without writing to the database")

    def handle(self, *args, **options):
        path = Path(options["csv"]).expanduser().resolve()
        if not path.is_file():
            raise CommandError(f"CSV file not found: {path}")

        grouped = {}
        with path.open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            missing = [field for field in REQUIRED if field not in (reader.fieldnames or [])]
            if missing:
                raise CommandError("Missing CSV columns: " + ", ".join(missing))
            for line, raw in enumerate(reader, start=2):
                row = {k: (v or "").strip() for k, v in raw.items()}
                absent = [field for field in REQUIRED if not row.get(field)]
                if absent:
                    raise CommandError(f"Line {line}: missing {', '.join(absent)}")
                sector = row["sector"].lower()
                if sector not in VALID_SECTORS:
                    raise CommandError(f"Line {line}: invalid sector '{sector}'")
                parsed = urlparse(row["source_url"])
                host = (parsed.hostname or "").lower()
                if parsed.scheme != "https" or not any(host == d or host.endswith("." + d) for d in ALLOWED_HOSTS):
                    raise CommandError(f"Line {line}: source_url must be HTTPS on an approved official domain")
                try:
                    requirements = json.loads(row.get("admission_requirements_json") or "{}")
                except json.JSONDecodeError as exc:
                    raise CommandError(f"Line {line}: invalid admission_requirements_json: {exc}")
                if not isinstance(requirements, dict):
                    raise CommandError(f"Line {line}: admission_requirements_json must be a JSON object")
                code = row["programme_code"]
                record = grouped.setdefault(code, {
                    "programme_name": row["programme_name"],
                    "qualification_level": row["qualification_level"],
                    "sector": sector,
                    "source_url": row["source_url"],
                    "source_name": row["source_name"],
                    "admission_requirements": requirements,
                    "requirements_status": row.get("requirements_status") or "not_verified",
                    "institutions": {},
                })
                if record["programme_name"].casefold() != row["programme_name"].casefold() or record["sector"] != sector:
                    raise CommandError(f"Line {line}: programme_code '{code}' is used for conflicting programme records")
                institution = {"institution_name": row["institution_name"]}
                for key in ("county", "campus", "institution_type", "institution_code"):
                    if row.get(key):
                        institution[key] = row[key]
                identity = (institution["institution_name"].casefold(), institution.get("campus", "").casefold())
                record["institutions"][identity] = institution

        if not grouped:
            raise CommandError("No programme rows found in CSV")

        if options["dry_run"]:
            self.stdout.write(self.style.SUCCESS(f"Validated {len(grouped)} programmes from {sum(len(v['institutions']) for v in grouped.values())} programme-institution rows. No database changes made."))
            return

        created = updated = 0
        with transaction.atomic():
            for code, row in grouped.items():
                institutions = list(row.pop("institutions").values())
                defaults = {
                    **row,
                    "institution_count": len(institutions),
                    "institutions": institutions,
                }
                obj, was_created = InstitutionProgramme.objects.update_or_create(
                    programme_code=code,
                    defaults=defaults,
                )
                created += int(was_created)
                updated += int(not was_created)
        self.stdout.write(self.style.SUCCESS(
            f"Import complete: {created} created, {updated} updated; {InstitutionProgramme.objects.count()} total additional programmes."
        ))
