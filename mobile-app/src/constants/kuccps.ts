/**
 * KCSE grade and estimated cluster calculations.
 *
 * IMPORTANT:
 * The subject groupings below are simplified estimates only.
 * They are not official KUCCPS programme-specific cluster requirements.
 * No institution cut-offs are fabricated or used to claim eligibility.
 */

import {
    cleanKcseGrades,
    kcseGradePoints,
    kcseSubjectName,
    summarizeKcse,
    type KcseGrade,
} from './kenyanGrading';

import {
    getStudyField,
    getStudyLevel,
    type Institution,
    type StudyLevel,
} from './kenyanInstitutions';

const ANY = 'any';
const HUMANITIES = ['history', 'geography', 'cre', 'ire', 'hre'];
const SCIENCES = ['biology', 'chemistry', 'physics'];
const LANGUAGE = ['english', 'kiswahili'];

type Slot = string[] | typeof ANY;

const FIELD_CLUSTERS: Record<string, Slot[]> = {
    computing: [['mathematics'], ['physics'], ANY, ANY],
    engineering: [['mathematics'], ['physics'], ['chemistry'], ANY],
    health: [['biology'], ['chemistry'], ['mathematics', 'physics'], LANGUAGE],
    agriculture: [['biology'], ['chemistry'], ['mathematics', 'physics', 'geography'], ANY],
    business: [['mathematics'], LANGUAGE, ANY, ANY],
    aviation: [['mathematics'], ['physics'], LANGUAGE, ANY],
    law: [LANGUAGE, HUMANITIES, ANY, ANY],
    education: [LANGUAGE, ANY, ANY, ANY],
    media: [LANGUAGE, ANY, ANY, ANY],
    arts: [LANGUAGE, ANY, ANY, ANY],
    social: [LANGUAGE, HUMANITIES, ANY, ANY],
    hospitality: [LANGUAGE, ANY, ANY, ANY],
    sports: [['biology'], LANGUAGE, ANY, ANY],
};

const COURSE_CLUSTERS: Record<string, Slot[]> = {
    'BSc Actuarial Science': [['mathematics'], SCIENCES, ANY, ANY],
    'Bachelor of Education (Science)': [['mathematics'], SCIENCES, SCIENCES, ANY],
};

const MIN_MEAN_FOR_LEVEL: Record<StudyLevel, KcseGrade> = {
    degree: 'C+',
    diploma: 'C-',
    certificate: 'D',
    artisan: 'E',
};

export interface ClusterResult {
    eligible: boolean;
    points: number;
    subjects: string[];
    missing: string | null;
}

export function getClusterSlots(course: string): Slot[] {
    return (
        COURSE_CLUSTERS[course] ??
        FIELD_CLUSTERS[getStudyField(course) ?? ''] ??
        [LANGUAGE, ANY, ANY, ANY]
    );
}

/**
 * Calculates an indicative cluster score using simplified field groupings.
 * This must not be represented as an official KUCCPS cluster score.
 */
export function computeClusterPoints(
    rawGrades: unknown,
    course: string,
): ClusterResult {
    const grades = cleanKcseGrades(rawGrades);
    const summary = summarizeKcse(grades);
    const used: string[] = [];
    const slots = getClusterSlots(course);

    const ordered = [...slots].sort(
        (a, b) => (a === ANY ? 1 : 0) - (b === ANY ? 1 : 0),
    );

    for (const slot of ordered) {
        const candidates = Object.keys(grades)
            .filter((id) => !used.includes(id))
            .filter((id) => slot === ANY || slot.includes(id))
            .sort(
                (a, b) =>
                    kcseGradePoints(grades[b]) - kcseGradePoints(grades[a]),
            );

        if (!candidates.length) {
            const needed =
                slot === ANY
                    ? 'another subject'
                    : slot.map(kcseSubjectName).join(' or ');
            return {
                eligible: false,
                points: 0,
                subjects: used,
                missing: needed,
            };
        }

        used.push(candidates[0]);
    }

    if (!summary.valid) {
        return {
            eligible: false,
            points: 0,
            subjects: used,
            missing: null,
        };
    }

    const r = used.reduce(
        (sum, id) => sum + kcseGradePoints(grades[id]),
        0,
    );
    const t = summary.totalPoints;
    const points = Math.sqrt((r / 48) * (t / 84)) * 48;

    return {
        eligible: true,
        points: Math.round(points * 1000) / 1000,
        subjects: used,
        missing: null,
    };
}

export interface PlacementCheck {
    qualifies: boolean;
    cutoff: number | null;
    margin: number | null;
    requirement: string;
}

/**
 * Eligibility remains unverified until official requirements for this
 * exact course and institution have been loaded.
 */
export function checkPlacement(
    institution: Institution,
    course: string,
    meanGrade: KcseGrade | null,
    cluster: ClusterResult | null,
): PlacementCheck {
    void institution;
    void course;
    void meanGrade;
    void cluster;

    return {
        qualifies: false,
        cutoff: null,
        margin: null,
        requirement:
            'Official programme-specific admission requirements have not been verified.',
    };
}

export const minimumMeanGradeFor = (course: string): KcseGrade =>
    MIN_MEAN_FOR_LEVEL[getStudyLevel(course)];
