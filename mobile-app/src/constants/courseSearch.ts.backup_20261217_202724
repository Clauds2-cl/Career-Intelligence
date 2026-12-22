// Every course the recommendation model can return, plus a search and a
// "do I qualify?" check that reuses the KCSE and KUCCPS logic.

import { effectiveMeanGrade, kcseGradePoints, KcseGrade } from './kenyanGrading';
import {
    getInstitutionsForCourse,
    getStudyField,
    getStudyLevel,
    StudyLevel,
} from './kenyanInstitutions';
import {
    checkPlacement,
    ClusterResult,
    computeClusterPoints,
    minimumMeanGradeFor,
} from './kuccps';

export const COURSE_CATALOG: string[] = [
    'Bachelor of Medicine and Surgery (MBChB)',
    'BSc Nursing',
    'BSc Computer Science',
    'BSc Information Technology',
    'BSc Actuarial Science',
    'Bachelor of Commerce',
    'Bachelor of Commerce (Finance)',
    'Bachelor of Procurement and Logistics',
    'Bachelor of Laws (LLB)',
    'Bachelor of Civil Engineering',
    'Bachelor of Mechanical Engineering',
    'Bachelor of Education (Arts)',
    'Bachelor of Education (Science)',
    'Bachelor of Physical Education',
    'Bachelor of Social Work',
    'BA Sociology',
    'BA Journalism and Mass Communication',
    'BA Film and Media Studies',
    'BA Fine Art',
    'Bachelor of Design',
    'BSc Agriculture',
    'BSc Horticulture',
    'BSc Environmental Science',
    'BSc Natural Resource Management',
    'BSc Hospitality and Tourism Management',
    'BSc Travel and Tourism Management',
    'BSc Aviation Management',
    'Bachelor of Air Transport Operations',
    'BSc Sports Science',
    'Diploma in Nursing (Community Health)',
    'Diploma in Information Communication Technology',
    'Diploma in Accounting',
    'Diploma in Business Management',
    'Diploma in Legal Studies',
    'Diploma in Engineering (Electrical/Mechanical)',
    'Diploma in Early Childhood Development Education',
    'Diploma in Social Work and Community Development',
    'Diploma in Mass Communication',
    'Diploma in Fine Art and Design',
    'Diploma in Agriculture',
    'Diploma in Environmental Studies',
    'Diploma in Hospitality and Tourism Management',
    'Diploma in Aviation Ground Operations',
    'Diploma in Sports Science',
    'Certificate in Nursing (Community Health)',
    'Certificate in Information Communication Technology',
    'Certificate in Accounting',
    'Certificate in Business Management',
    'Certificate in Legal Studies',
    'Certificate in Engineering (Electrical/Mechanical)',
    'Certificate in Early Childhood Development Education',
    'Certificate in Social Work and Community Development',
    'Certificate in Mass Communication',
    'Certificate in Fine Art and Design',
    'Certificate in Agriculture',
    'Certificate in Environmental Studies',
    'Certificate in Hospitality and Tourism Management',
    'Certificate in Aviation Ground Operations',
    'Certificate in Sports Science',
    'Artisan/Basic Skills Training in Community Health Assistance',
    'Artisan/Basic Skills Training in Electrical Installation',
    'Artisan/Basic Skills Training in Bookkeeping',
    'Artisan/Basic Skills Training in Paralegal Studies',
    'Artisan/Basic Skills Training in Community Development',
    'Artisan/Basic Skills Training in Environmental Care',
    'Artisan/Basic Skills Training in Airport Ground Handling',
    'Artisan/Basic Skills Training in Sports Coaching',
];

const normalise = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Everyday words people type, mapped to words in the course names.
const SYNONYMS: Record<string, string[]> = {
    medicine: ['medicine', 'mbchb', 'doctor'],
    doctor: ['medicine'],
    nurse: ['nursing'],
    ict: ['information', 'computer'],
    it: ['information technology'],
    computer: ['computer', 'information'],
    law: ['laws', 'legal', 'paralegal'],
    lawyer: ['laws'],
    teacher: ['education'],
    teaching: ['education'],
    engineer: ['engineering'],
    accounts: ['accounting', 'bookkeeping', 'finance'],
    business: ['business', 'commerce', 'procurement'],
    media: ['media', 'journalism', 'communication'],
    art: ['art', 'design'],
    farming: ['agriculture', 'horticulture'],
    hotel: ['hospitality', 'tourism'],
    pilot: ['aviation', 'air transport'],
    sports: ['sports', 'physical education'],
};

export function searchCourses(query: string, level?: StudyLevel | 'all'): string[] {
    const words = normalise(query).split(' ').filter(Boolean);

    return COURSE_CATALOG.filter((course) => {
        if (level && level !== 'all' && courseLevel(course) !== level) return false;
        if (words.length === 0) return true;

        const name = normalise(course);
        const nameWords = name.split(' ');
        // Single words match the start of a word ("comp" finds "Computer");
        // phrases match anywhere.
        const hit = (option: string) =>
            option.includes(' ')
                ? name.includes(option)
                : nameWords.some((w) => w.startsWith(option));

        return words.every((word) => [word, ...(SYNONYMS[word] ?? [])].some(hit));
    });
}

export const courseLevel = (course: string): StudyLevel => getStudyLevel(course);

export const courseField = (course: string) => getStudyField(course);

export interface CourseQualification {
    course: string;
    level: StudyLevel;
    meanGrade: KcseGrade | null;
    minimumMeanGrade: KcseGrade;
    meetsMinimum: boolean;
    /** Degree courses only. */
    cluster: ClusterResult | null;
    qualifyingInstitutions: number;
    totalInstitutions: number;
    /** 'yes' = at least one institution, 'close' = within 2 points, 'no'. */
    verdict: 'yes' | 'close' | 'no';
}

export function checkCourseQualification(
    course: string,
    kcseGrades: unknown,
    certificateMeanGrade?: unknown,
): CourseQualification {
    const match = getInstitutionsForCourse(course);
    const meanGrade = effectiveMeanGrade(kcseGrades, certificateMeanGrade);
    const minimumMeanGrade = minimumMeanGradeFor(course);
    const meetsMinimum =
        meanGrade !== null &&
        kcseGradePoints(meanGrade) >= kcseGradePoints(minimumMeanGrade);

    const cluster =
        match.level === 'degree' ? computeClusterPoints(kcseGrades, course) : null;

    const checks = match.institutions.map((institution) =>
        checkPlacement(institution, course, meanGrade, cluster),
    );
    const qualifyingInstitutions = checks.filter((check) => check.qualifies).length;
    const bestMargin = Math.max(-Infinity, ...checks.map((check) => check.margin ?? -Infinity));

    const verdict: CourseQualification['verdict'] =
        qualifyingInstitutions > 0
            ? 'yes'
            : meetsMinimum && bestMargin > -2
              ? 'close'
              : 'no';

    return {
        course,
        level: match.level,
        meanGrade,
        minimumMeanGrade,
        meetsMinimum,
        cluster,
        qualifyingInstitutions,
        totalInstitutions: match.institutions.length,
        verdict,
    };
}
