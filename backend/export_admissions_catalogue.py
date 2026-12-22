import csv
import json
from admissions.models import TVETProgramme, InstitutionProgramme

fields = ["sector","programme_code","programme_name","qualification_level","institutions","source_name","source_url","requirements_status","admission_requirements"]

with open(r"C:\Users\CMN\Downloads\admissions_catalogue_for_requirements.csv", "w", newline="", encoding="utf-8-sig") as f:
    writer = csv.DictWriter(f, fieldnames=fields)
    writer.writeheader()
    for p in TVETProgramme.objects.all():
        writer.writerow({"sector":"tvet","programme_code":p.course_code,"programme_name":p.course_name,"qualification_level":p.qualification_level,"institutions":json.dumps(p.institutions, ensure_ascii=False),"source_name":p.source_name,"source_url":p.source_url,"requirements_status":p.requirements_status,"admission_requirements":json.dumps(p.admission_requirements, ensure_ascii=False)})
    for p in InstitutionProgramme.objects.all():
        writer.writerow({"sector":p.sector,"programme_code":p.programme_code,"programme_name":p.programme_name,"qualification_level":p.qualification_level,"institutions":json.dumps(p.institutions, ensure_ascii=False),"source_name":p.source_name,"source_url":p.source_url,"requirements_status":p.requirements_status,"admission_requirements":json.dumps(p.admission_requirements, ensure_ascii=False)})

print("Export completed:", TVETProgramme.objects.count(), "TVET records and", InstitutionProgramme.objects.count(), "additional records.")
