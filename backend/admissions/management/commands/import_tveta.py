import re
import subprocess
import time
from urllib.parse import urljoin, urlparse, parse_qs
from html.parser import HTMLParser

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from admissions.models import TVETProgramme

BASE = "https://tveta.go.ke/tvet-courses/"
USER_AGENT = "Mozilla/5.0 (compatible; CareerIntelligenceResearch/1.0)"


class TableParser(HTMLParser):
    """Collect table rows and the links contained in each cell."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.links = []
        self.in_table = False
        self.row = None
        self.cell = None
        self.anchor_href = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "table":
            self.in_table = True
        elif self.in_table and tag == "tr":
            self.row = []
        elif self.in_table and tag in ("td", "th"):
            self.cell = {"text": "", "links": []}
        elif self.in_table and tag == "a":
            self.anchor_href = attrs.get("href")
            if self.anchor_href:
                self.links.append(self.anchor_href)
                if self.cell is not None:
                    self.cell["links"].append(self.anchor_href)

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"] += data

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.cell["text"] = re.sub(r"\s+", " ", self.cell["text"]).strip()
            self.row.append(self.cell)
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if self.row:
                self.rows.append(self.row)
            self.row = None
        elif tag == "a":
            self.anchor_href = None
        elif tag == "table":
            self.in_table = False


def fetch(url, timeout=45):
    """Download through curl.exe, using the Windows certificate store."""
    result = subprocess.run(
        [
            "curl.exe", "-L", "--fail", "--silent", "--show-error",
            "--max-time", str(timeout), "--retry", "2",
            "--retry-delay", "1", "-A", USER_AGENT, url
        ],
        capture_output=True,
        text=False,
    )
    if result.returncode:
        message = result.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"curl failed ({result.returncode}): {message}")
    return result.stdout.decode("utf-8", errors="replace")


def parse_page(html):
    parser = TableParser()
    parser.feed(html)
    return parser


def cell_text(row, index):
    if index >= len(row):
        return ""
    return row[index]["text"].strip()


def cell_link(row, index):
    if index >= len(row) or not row[index]["links"]:
        return ""
    return row[index]["links"][0]


def get_index_courses(max_pages, delay):
    courses = {}
    pages_read = 0

    for page in range(1, max_pages + 1):
        url = BASE if page == 1 else f"{BASE}?page={page}"
        try:
            parser = parse_page(fetch(url))
        except Exception as exc:
            if page == 1:
                raise CommandError(f"Could not download TVETA course directory: {exc}")
            raise CommandError(f"Could not download course-directory page {page}: {exc}")

        page_courses = 0
        for row in parser.rows:
            if len(row) < 7:
                continue
            number = cell_text(row, 0)
            name = cell_text(row, 1)
            code = cell_text(row, 2)
            if not number.isdigit() or not name or not code:
                continue

            detail_href = cell_link(row, 6)
            detail_url = urljoin(BASE, detail_href) if detail_href else urljoin(BASE, code)
            count_match = re.search(r"\d+", cell_text(row, 5))
            listed_count = int(count_match.group()) if count_match else 0

            courses[code] = {
                "course_code": code,
                "course_name": name,
                "qualification_level": cell_text(row, 3),
                "examining_body": cell_text(row, 4),
                "listed_count": listed_count,
                "source_url": detail_url,
            }
            page_courses += 1

        pages_read = page
        print(f"Directory page {page}: {page_courses} courses")
        if page_courses == 0:
            break
        time.sleep(delay)

    return list(courses.values()), pages_read


def institution_rows_for_course(course_url, max_pages, delay):
    institutions = {}
    pages_read = 0

    for page in range(1, max_pages + 1):
        if page == 1:
            url = course_url
        else:
            separator = "&" if "?" in course_url else "?"
            url = f"{course_url}{separator}page={page}"

        parser = parse_page(fetch(url))
        page_count = 0

        for row in parser.rows:
            if len(row) < 8:
                continue
            number = cell_text(row, 0)
            name = cell_text(row, 1)
            registration = cell_text(row, 2)
            if not number.isdigit() or not name or not registration:
                continue

            detail_href = cell_link(row, 7)
            institution_url = urljoin(course_url, detail_href) if detail_href else ""
            # Registration number is the stable identifier in the TVETA register.
            institutions[registration.upper()] = {
                "name": name,
                "registration_number": registration,
                "category": cell_text(row, 3),
                "type": cell_text(row, 4),
                "county": cell_text(row, 5),
                "licence_expiry": cell_text(row, 6),
                "detail_url": institution_url,
                "source": "TVETA",
            }
            page_count += 1

        pages_read = page
        print(f"    Institution page {page}: {page_count} records")
        if page_count == 0:
            break
        time.sleep(delay)

    return list(institutions.values()), pages_read


class Command(BaseCommand):
    help = "Import TVETA courses and their complete paginated institution lists."

    def add_arguments(self, parser):
        parser.add_argument("--max-index-pages", type=int, default=120)
        parser.add_argument("--max-institution-pages", type=int, default=30)
        parser.add_argument("--max-courses", type=int, default=0,
                            help="Limit courses for testing; 0 imports all.")
        parser.add_argument("--delay", type=float, default=0.15)
        parser.add_argument("--dry-run", action="store_true",
                            help="Fetch and parse data without writing to the database.")

    def handle(self, *args, **opts):
        if opts["max_index_pages"] < 1 or opts["max_institution_pages"] < 1:
            raise CommandError("Page limits must be at least 1.")

        courses, pages_read = get_index_courses(
            opts["max_index_pages"], opts["delay"]
        )
        if not courses:
            raise CommandError("No course rows were found; database was not changed.")

        if opts["max_courses"]:
            courses = courses[:opts["max_courses"]]

        self.stdout.write(
            f"Found {len(courses)} unique course codes across "
            f"{pages_read} directory page(s)."
        )

        now = timezone.now()
        imported = 0
        failed = 0
        total_institutions = 0

        for index, course in enumerate(courses, start=1):
            self.stdout.write(
                f"[{index}/{len(courses)}] {course['course_name']} ({course['course_code']})"
            )
            try:
                institutions, institution_pages = institution_rows_for_course(
                    course["source_url"],
                    opts["max_institution_pages"],
                    opts["delay"],
                )
                if not institutions:
                    raise ValueError(
                        "No institution records parsed; existing database record left unchanged."
                    )

                total_institutions += len(institutions)
                self.stdout.write(
                    f"    Parsed {len(institutions)} unique institutions "
                    f"across {institution_pages} page(s); directory count "
                    f"shows {course['listed_count']}."
                )

                if not opts["dry_run"]:
                    TVETProgramme.objects.update_or_create(
                        course_code=course["course_code"],
                        defaults={
                            "course_name": course["course_name"],
                            "qualification_level": course["qualification_level"],
                            "examining_body": course["examining_body"],
                            "institution_count": len(institutions),
                            "institutions": institutions,
                            "source_url": course["source_url"],
                            "source_name": "TVETA",
                            "verified_at": now,
                            # TVETA's licensed-course list is not a KCSE admission rule.
                            "admission_requirements": {},
                            "requirements_status": "not_verified",
                        },
                    )
                imported += 1

            except Exception as exc:
                failed += 1
                self.stderr.write(
                    self.style.WARNING(
                        f"    SKIPPED {course['course_code']}: {exc}"
                    )
                )

        mode = "DRY RUN - no database changes" if opts["dry_run"] else "DATABASE UPDATED"
        self.stdout.write(self.style.SUCCESS(
            f"{mode}. Courses processed: {imported}; failed: {failed}; "
            f"institution records parsed: {total_institutions}."
        ))
        if failed:
            self.stdout.write(self.style.WARNING(
                "Some courses were skipped. Existing records for those courses were not overwritten."
            ))
