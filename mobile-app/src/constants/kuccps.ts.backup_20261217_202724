/**
 * KUCCPS-style placement check for KCSE learners.
 *
 * Cluster points use the KUCCPS weighted formula:
 *     C = sqrt( (r / 48) * (t / 84) ) * 48
 * r = points of the 4 cluster subjects for the programme (max 48)
 * t = aggregate points of the 7 subjects used for the mean grade (max 84)
 *
 * Cluster subject rules are simplified per field. Cut-off points are
 * SAMPLE values for illustration: KUCCPS publishes the real cut-offs
 * every placement cycle, and they change year to year.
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

// Sample base cut-offs (out of 48) for a typical public university.
const FIELD_BASE: Record<string, number> = {
    health: 40.5, engineering: 41, computing: 38.5, law: 41.5, business: 33,
    aviation: 37, media: 33.5, agriculture: 30, education: 31, arts: 30,
    social: 29.5, hospitality: 30.5, sports: 28,
};

const COURSE_BASE: Record<string, number> = {
    'Bachelor of Medicine and Surgery (MBChB)': 45.2,
    'BSc Pharmacy': 43.4,
    'BSc Nursing': 40.8,
    'BSc Actuarial Science': 40.6,
    'Bachelor of Education (Science)': 33,
};

// How competitive each institution usually is (sample offsets).
const INSTITUTION_OFFSET: Record<string, number> = {
    uon: 2.1, strathmore: 1.8, jkuat: 1.5, ku: 1.2, moi: 0.4, tuk: 0.2,
    dekut: 0, egerton: -0.3, daystar: -0.4, mmu: -0.5, maseno: -0.6,
    tum: -0.8, mmust: -1, easa: -1, uoe: -1.4, kca: -1.6, kemu: -2,
    mku: -2.2, zetech: -2.6,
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

/** Weighted cluster points for a degree programme. */
export function computeClusterPoints(
    rawGrades: unknown,
    course: string,
): ClusterResult {
    const grades = cleanKcseGrades(rawGrades);
    const summary = summarizeKcse(grades);
    const used: string[] = [];
    const slots = getClusterSlots(course);

    // Fill specific slots first so "any" never steals a required subject.
    const ordered = [...slots].sort(
        (a, b) => (a === ANY ? 1 : 0) - (b === ANY ? 1 : 0),
    );

    for (const slot of ordered) {
        const candidates = Object.keys(grades)
            .filter((id) => !used.includes(id))
            .filter((id) => slot === ANY || slot.includes(id))
            .sort((a, b) => kcseGradePoints(grades[b]) - kcseGradePoints(grades[a]));

        if (!candidates.length) {
            const needed =
                slot === ANY
                    ? 'another subject'
                    : slot.map(kcseSubjectName).join(' or ');
            return { eligible: false, points: 0, subjects: used, missing: needed };
        }

        used.push(candidates[0]);
    }

    if (!summary.valid) {
        return { eligible: false, points: 0, subjects: used, missing: null };
    }

    const r = used.reduce((sum, id) => sum + kcseGradePoints(grades[id]), 0);
    const t = summary.totalPoints;
    const points = Math.sqrt((r / 48) * (t / 84)) * 48;

    return {
        eligible: true,
        points: Math.round(points * 1000) / 1000,
        subjects: used,
        missing: null,
    };
}

function jitter(id: string, course: string): number {
    let hash = 0;
    for (const char of id + course) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return ((Math.abs(hash) % 81) - 40) / 100; // -0.40 … +0.40
}

/** Sample cut-off points for a programme at an institution. */
export function sampleCutoff(institution: Institution, course: string): number {
    const base =
        COURSE_BASE[course] ??
        FIELD_BASE[getStudyField(course) ?? ''] ??
        32;
    const value =
        base + (INSTITUTION_OFFSET[institution.id] ?? -1.5) + jitter(institution.id, course);

    return Math.round(Math.min(value, 47.6) * 1000) / 1000;
}

export interface PlacementCheck {
    qualifies: boolean;
    /** Degree: cluster cut-off. Other levels: null. */
    cutoff: number | null;
    /** Points above (+) or below (−) the cut-off. */
    margin: number | null;
    requirement: string;
}

export function checkPlacement(
    institution: Institution,
    course: string,
    meanGrade: KcseGrade | null,
    cluster: ClusterResult | null,
): PlacementCheck {
    const level = getStudyLevel(course);
    const minimum = MIN_MEAN_FOR_LEVEL[level];
    const meetsMean =
        meanGrade !== null &&
        kcseGradePoints(meanGrade) >= kcseGradePoints(minimum);

    if (level !== 'degree') {
        return {
            qualifies: meetsMean,
            cutoff: null,
            margin: null,
            requirement: `Mean grade ${minimum} and above`,
        };
    }

    const cutoff = sampleCutoff(institution, course);
    const points = cluster?.eligible ? cluster.points : 0;
    const margin = Math.round((points - cutoff) * 1000) / 1000;

    return {
        qualifies: meetsMean && Boolean(cluster?.eligible) && margin >= 0,
        cutoff,
        margin,
        requirement: `Mean grade C+ and cluster points ${cutoff.toFixed(3)}`,
    };
}

export const minimumMeanGradeFor = (course: string): KcseGrade =>
    MIN_MEAN_FOR_LEVEL[getStudyLevel(course)];
