import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { effectiveMeanGrade } from '../constants/kenyanGrading';
import { AdmissionsProgramme, ProgrammeInstitution, getProgrammes } from '../../app/services/api';

type Props = {
    programme?: AdmissionsProgramme;
    course?: string;
    kcseGrades?: Record<string, string>;
    certificateMeanGrade?: string;
    isCbc?: boolean;
};

const C = {
    card: '#FFFFFF',
    border: '#ECE9F3',
    raised: '#F7F6FB',
    divider: '#ECE9F3',
    text: '#1E1B2E',
    muted: '#8A869A',
    accent: '#5B47E0',
    warn: '#B46514',
};

function displayValue(value: unknown): string {
    if (value === null || value === undefined || value === '') return '';
    return String(value);
}

function institutionName(item: ProgrammeInstitution): string {
    return displayValue(item.institution_name ?? item.name) || 'Institution name unavailable';
}

function normalizeSubject(value: string): string {
    const key = value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases: Record<string, string> = {
        eng: 'english', kis: 'kiswahili', bio: 'biology', biologicalsciences: 'biology',
        chem: 'chemistry', phy: 'physics', physicalsciences: 'physics',
        mata: 'mathematicsa', matha: 'mathematicsa', mathematicsa: 'mathematicsa',
        matb: 'mathematicsb', mathb: 'mathematicsb', mathematicsb: 'mathematicsb',
        mat: 'mathematics', maths: 'mathematics', mathematics: 'mathematics',
        bst: 'businessstudies', bsc: 'biology', psc: 'physics',
        gen: 'generalscience', cre: 'cre', ire: 'ire', hre: 'hre',
        computerstudies: 'computerstudies', artsdesign: 'artanddesign',
        artanddesign: 'artanddesign', technicaldrawing: 'technicaldrawing',
        powermechanics: 'powermechanics', buildingconstruction: 'buildingconstruction',
        homesci: 'homescience', homesience: 'homescience',
        historyandgovernment: 'history', christianreligiouseducation: 'cre',
        islamicreligiouseducation: 'ire', hindureligiouseducation: 'hre',
        religiouseducation: 'religiouseducation', woodwork: 'woodwork',
        metalwork: 'metalwork', electricity: 'electricity',
        geography: 'geography', agriculture: 'agriculture',
        commerce: 'commerce', economics: 'economics',
        arabic: 'arabic', french: 'french', german: 'german', music: 'music',
    };
    return aliases[key] || key;
}

const GRADE_RANK: Record<string, number> = {
    'A': 12, 'A-': 11, 'B+': 10, 'B': 9, 'B-': 8,
    'C+': 7, 'C': 6, 'C-': 5, 'D+': 4, 'D': 3, 'D-': 2, 'E': 1,
};

function gradeRank(value: unknown): number {
    const grade = String(value ?? '').trim().toUpperCase().replace(/\s/g, '');
    return GRADE_RANK[grade] ?? 0;
}

function subjectGrade(
    grades: Record<string, string>,
    aliases: string[],
): number {
    const entries = Object.entries(grades).map(([key, value]) => ({
        key: normalizeSubject(key),
        grade: gradeRank(value),
    }));
    for (const alias of aliases) {
        const wanted = normalizeSubject(alias);
        const exact = entries.find(entry => entry.key === wanted);
        if (exact) return exact.grade;

        // Many KCSE forms store Mathematics as one subject, while KUCCPS
        // distinguishes Mathematics A and Mathematics B.
        if (wanted === 'mathematics_a') {
            const generalMath = entries.find(entry => entry.key === 'mathematics');
            if (generalMath) return generalMath.grade;
        }
    }
    return 0;
}

function meetsAdmissionRequirements(
    programme: AdmissionsProgramme,
    grades?: Record<string, string>,
    meanGrade?: string | null,
): boolean {
    const requirements = programme.admission_requirements as {
        requirement_scope?: string;
        minimum_mean_grade?: string;
        subject_rules?: Array<{
            any_of?: Array<string | { subject: string; minimum_grade: string }>;
            minimum_grade?: string;
            min_count?: number;
        }>;
    };

    if (
        programme.requirements_status !== 'verified' ||
        requirements?.requirement_scope !== 'full' ||
        !requirements.minimum_mean_grade ||
        !grades ||
        !meanGrade
    ) return false;

    if (gradeRank(meanGrade) < gradeRank(requirements.minimum_mean_grade)) return false;

    return (requirements.subject_rules || []).every(rule => {
        const options = rule.any_of || [];
        const minCount = rule.min_count || 1;
        const passedSubjects = new Set<string>();
        options.forEach(option => {
            const subject = typeof option === 'string' ? option : option.subject;
            const minimum = typeof option === 'string'
                ? rule.minimum_grade
                : option.minimum_grade;
            if (minimum && subjectGrade(grades, [subject]) >= gradeRank(minimum)) {
                passedSubjects.add(normalizeSubject(subject));
            }
        });
        return passedSubjects.size >= minCount;
    });
}

export default function InstitutionList({
    programme,
    course,
    kcseGrades,
    certificateMeanGrade,
    isCbc,
}: Props) {
    const [matchedProgrammes, setMatchedProgrammes] = useState<AdmissionsProgramme[]>([]);
    const [loading, setLoading] = useState(false);
    const [lookupError, setLookupError] = useState('');

    useEffect(() => {
        if (programme || !course?.trim()) return;

        let active = true;
        const timer = setTimeout(() => {
            if (!active) return;
            setLoading(true);
            setLookupError('');
            setMatchedProgrammes([]);

            const stripDegreePrefix = (value: string) =>
                value.toLowerCase()
                    .replace(/\bbachelor\s+of\s+science\b/g, '')
                    .replace(/\bbachelor\s+of\b/g, '')
                    .replace(/\bbsc\b/g, '')
                    .replace(/\bba\b/g, '')
                    .replace(/[()]/g, ' ')
                    .replace(/\bin\b/g, ' ')
                    .replace(/[^a-z0-9]+/g, ' ')
                    .trim()
                    .replace(/\s+/g, ' ');
            const searchTerm = stripDegreePrefix(course);
            getProgrammes(searchTerm || course.trim(), 1, 100)
                .then(response => {
                    if (!active) return;
                    const normalize = (value: string) =>
                        stripDegreePrefix(value).replace(/\s+/g, '');
                    const query = normalize(course);
                    const exactMatches = response.results.filter(item => {
                        const name = normalize(item.course_name);
                        if (query && name === query) return true;
                        // Retain close programme-title matches without matching
                        // unrelated courses such as Computer Technology.
                        return query.length >= 6 && name.includes(query);
                    });
                    setMatchedProgrammes(exactMatches);
                })
                .catch(() => {
                    if (active) setLookupError('Could not load programme information. Please try again.');
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        }, 0);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [programme, course]);

    const meanGrade = kcseGrades
        ? effectiveMeanGrade(kcseGrades, certificateMeanGrade)
        : null;

    const institutions = Array.isArray(programme?.institutions)
        ? programme.institutions
        : [];
    const eligible = Boolean(
        programme &&
        !isCbc &&
        kcseGrades &&
        meetsAdmissionRequirements(programme, kcseGrades, meanGrade),
    );
    const hasVerifiedRequirements = Boolean(
        programme &&
        programme.requirements_status === 'verified' &&
        (programme.admission_requirements as { requirement_scope?: string })?.requirement_scope === 'full',
    );
    const eligibleInstitutions = eligible ? institutions : [];

    if (!programme) {
        return (
            <View style={styles.wrapper}>
                <Text style={styles.headerText}>
                    Institutions for {course || 'this course'}
                </Text>
                {loading && <Text style={styles.noteText}>Loading matching institutions...</Text>}
                {!!lookupError && <Text style={styles.noteText}>{lookupError}</Text>}
                {!loading && !lookupError && matchedProgrammes.length === 0 && (
                    <Text style={styles.noteText}>
                        No verified admission options can currently be confirmed for this recommendation.
                    </Text>
                )}
                {matchedProgrammes.map(item => (
                    <InstitutionList
                        key={item.course_code}
                        programme={item}
                        kcseGrades={kcseGrades}
                        certificateMeanGrade={certificateMeanGrade}
                        isCbc={isCbc}
                    />
                ))}
            </View>
        );
    }

    return (
        <View style={styles.wrapper}>
            <View style={styles.header}>
                <Ionicons name="business-outline" size={17} color={C.accent} />
                <Text style={styles.headerText}>Institutions offering this programme</Text>
                <View style={styles.countPill}>
                    <Text style={styles.countText}>
                        {eligibleInstitutions.length}
                    </Text>
                </View>
            </View>

            <Text style={styles.programmeCode}>
                {programme.course_code} · {programme.qualification_level}
            </Text>

            {isCbc && (
                <Text style={styles.noteText}>
                    KCSE admission requirements cannot be assessed from KJSEA results. Your Senior School KCSE results will be needed.
                </Text>
            )}
            {!kcseGrades && !isCbc && (
                <Text style={styles.noteText}>
                    Enter your KCSE subject grades to check verified admission requirements.
                </Text>
            )}
            {!hasVerifiedRequirements && !isCbc && (
                <Text style={styles.noteText}>
                    Verified programme-specific entry requirements are not yet available, so institutions are not labelled as eligible.
                </Text>
            )}
            {hasVerifiedRequirements && kcseGrades && !eligible && !isCbc && (
                <Text style={styles.noteText}>
                    Your recorded grades do not meet all published minimum requirements for this programme.
                </Text>
            )}

            {kcseGrades && (
                <View style={styles.summary}>
                    <Text style={styles.summaryLabel}>YOUR KCSE RESULTS</Text>
                    <Text style={styles.summaryText}>
                        Mean grade entered/calculated: {meanGrade ?? 'Not available'}
                    </Text>

                    <Text style={styles.summaryText}>
                        {eligible
                            ? 'Your recorded grades meet the published minimum requirements for this programme.'
                            : 'Eligibility is not confirmed from your recorded grades.'}
                    </Text>
                </View>
            )}

            {eligibleInstitutions.length === 0 ? (
                <View style={styles.noteBox}>
                    <Ionicons name="alert-circle-outline" size={19} color={C.warn} />
                    <Text style={styles.noteText}>
                        No institution is shown as eligible because the published requirements have not been met or cannot yet be verified.
                    </Text>
                </View>
            ) : (
                eligibleInstitutions.map((item, index) => (
                    <View
                        key={`${programme.course_code}-${displayValue(item.registration_number) || index}`}
                        style={styles.item}
                    >
                        <View style={styles.itemIcon}>
                            <Ionicons name="school-outline" size={18} color={C.accent} />
                        </View>
                        <View style={styles.itemBody}>
                            <Text style={styles.itemName}>{institutionName(item)}</Text>

                            {!!item.county && (
                                <Text style={styles.itemMeta}>
                                    County: {displayValue(item.county)}
                                </Text>
                            )}

                            {!!item.registration_number && (
                                <Text style={styles.itemMeta}>
                                    Registration: {displayValue(item.registration_number)}
                                </Text>
                            )}

                            {!!item.category && (
                                <Text style={styles.itemMeta}>
                                    Category: {displayValue(item.category)}
                                </Text>
                            )}

                            {!!item.type && (
                                <Text style={styles.itemMeta}>
                                    Type: {displayValue(item.type)}
                                </Text>
                            )}

                            {!!item.licence_expiry && (
                                <Text style={styles.itemMeta}>
                                    Licence expiry: {displayValue(item.licence_expiry)}
                                </Text>
                            )}
                        </View>
                    </View>
                ))
            )}

            <View style={styles.noteBox}>
                <Ionicons name="information-circle-outline" size={19} color={C.accent} />
                <Text style={styles.noteText}>
                    These institutions offer the programme and are shown because your recorded grades meet the published minimum academic requirements. Final admission remains subject to placement competition, available capacity and confirmation by the institution.
                </Text>
            </View>

            <Text style={styles.source}>
                Source: {programme.source_name || 'Official source'} ·
                {' '}Record checked: {programme.verified_at
                    ? new Date(programme.verified_at).toLocaleDateString()
                    : 'Date not supplied'}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        marginTop: 10,
        backgroundColor: C.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.border,
        padding: 13,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
    headerText: {
        flex: 1,
        color: C.text,
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
    },
    countPill: { backgroundColor: C.raised, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2 },
    countText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
    programmeCode: { color: C.muted, fontSize: 10, marginBottom: 8, fontFamily: 'Poppins_500Medium' },
    summary: { backgroundColor: C.raised, borderRadius: 14, padding: 12, marginBottom: 10 },
    summaryLabel: { color: C.accent, fontSize: 10, letterSpacing: 1.2, fontFamily: 'Poppins_600SemiBold' },
    summaryValue: { color: C.text, fontSize: 24, marginTop: 2, fontFamily: 'Poppins_600SemiBold' },
    summaryOutOf: { color: C.muted, fontSize: 13, fontFamily: 'Poppins_400Regular' },
    summaryText: { color: C.muted, fontSize: 11, lineHeight: 16, fontFamily: 'Poppins_400Regular' },
    item: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.divider },
    itemIcon: {
        width: 34, height: 34, borderRadius: 10, backgroundColor: C.raised,
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
    },
    itemBody: { flex: 1 },
    itemName: { color: C.text, fontSize: 12, lineHeight: 18, fontFamily: 'Poppins_600SemiBold' },
    itemMeta: { color: C.muted, fontSize: 10, marginTop: 2, fontFamily: 'Poppins_400Regular' },
    noteBox: { flexDirection: 'row', gap: 9, backgroundColor: C.raised, borderRadius: 13, padding: 11, marginTop: 9 },
    noteText: { flex: 1, color: C.muted, fontSize: 11, lineHeight: 17, fontFamily: 'Poppins_400Regular' },
    source: { color: C.muted, fontSize: 9, marginTop: 10, fontFamily: 'Poppins_400Regular' },
});
