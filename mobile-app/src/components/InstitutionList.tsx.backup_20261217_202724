import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
    getInstitutionsForCourse,
    isKcseRetake,
    LEVEL_DETAILS,
    type InstitutionType,
} from '../constants/kenyanInstitutions';
import {
    checkPlacement,
    computeClusterPoints,
    minimumMeanGradeFor,
    type PlacementCheck,
} from '../constants/kuccps';
import {
    effectiveMeanGrade,
    kcseSubjectName,
} from '../constants/kenyanGrading';

const INITIAL_COUNT = 5;

// Dark theme, matching the recommendation and dashboard screens.
const C = {
    card: '#FFFFFF',
    border: '#ECE9F3',
    raised: '#F7F6FB',
    divider: '#ECE9F3',
    text: '#1E1B2E',
    muted: '#8A869A',
    accent: '#5B47E0',
    good: '#14855F',
    goodBg: '#E2F6EF',
    warn: '#B46514',
    warnBg: '#FDEEDC',
};

const TYPE_ICON: Record<InstitutionType, keyof typeof Ionicons.glyphMap> = {
    'Public University': 'library-outline',
    'Private University': 'library-outline',
    'National Polytechnic': 'construct-outline',
    'TVET Institute': 'construct-outline',
    'Medical Training College': 'medkit-outline',
    'Specialised College': 'ribbon-outline',
    'Teachers Training College': 'book-outline',
};

type Props = {
    course: string;
    /** KCSE subject grades. When given, placement is checked KUCCPS-style. */
    kcseGrades?: Record<string, string>;
    /** Mean grade from the certificate, if the learner entered one. */
    certificateMeanGrade?: string;
    /** CBC learners have no KCSE yet. */
    isCbc?: boolean;
};

/**
 * Kenyan institutions offering a recommended course, shown directly
 * below the recommended course.
 */
export default function InstitutionList({
    course,
    kcseGrades,
    certificateMeanGrade,
    isCbc,
}: Props) {
    const [expanded, setExpanded] = useState(false);

    const match = useMemo(() => getInstitutionsForCourse(course), [course]);
    const details = LEVEL_DETAILS[match.level];
    const isDegree = match.level === 'degree';

    const meanGrade = kcseGrades
        ? effectiveMeanGrade(kcseGrades, certificateMeanGrade)
        : null;

    const cluster = useMemo(
        () => (kcseGrades && isDegree ? computeClusterPoints(kcseGrades, course) : null),
        [kcseGrades, isDegree, course],
    );

    const rows = useMemo(() => {
        const list = match.institutions.map((institution) => ({
            institution,
            check: kcseGrades
                ? checkPlacement(institution, course, meanGrade, cluster)
                : null,
        }));

        if (kcseGrades) {
            // Qualifying institutions first, then the closest misses.
            list.sort(
                (a, b) =>
                    Number(b.check?.qualifies) - Number(a.check?.qualifies) ||
                    (b.check?.margin ?? 0) - (a.check?.margin ?? 0),
            );
        }

        return list;
    }, [match, kcseGrades, course, meanGrade, cluster]);

    if (isKcseRetake(course)) {
        return (
            <View style={styles.wrapper}>
                <SectionHeader count={null} />
                <View style={styles.noteBox}>
                    <Ionicons name="refresh-circle-outline" size={20} color={C.accent} />
                    <Text style={styles.noteText}>
                        Register as a KNEC private candidate at a registered
                        examination centre near you (most public secondary
                        schools). Many TVETs also accept KCSE D- and below for
                        artisan courses while you prepare to re-sit.
                    </Text>
                </View>
            </View>
        );
    }

    if (rows.length === 0) return null;

    const qualifiedCount = rows.filter((row) => row.check?.qualifies).length;
    const visible = expanded ? rows : rows.slice(0, INITIAL_COUNT);

    return (
        <View style={styles.wrapper}>
            <SectionHeader count={rows.length} />

            <View style={styles.factsRow}>
                <Fact icon="ribbon-outline" label={details.label} />
                <Fact icon="time-outline" label={details.duration} />
                <Fact
                    icon="checkmark-done-outline"
                    label={`Minimum mean grade ${minimumMeanGradeFor(course)}`}
                />
            </View>

            {kcseGrades && (
                <View style={styles.summary}>
                    {isDegree && cluster && (
                        cluster.eligible ? (
                            <>
                                <Text style={styles.summaryLabel}>YOUR CLUSTER POINTS</Text>
                                <Text style={styles.summaryValue}>
                                    {cluster.points.toFixed(3)}
                                    <Text style={styles.summaryOutOf}> / 48</Text>
                                </Text>
                                <Text style={styles.summaryText}>
                                    Cluster subjects:{' '}
                                    {cluster.subjects.map(kcseSubjectName).join(', ')}
                                </Text>
                            </>
                        ) : (
                            <Text style={[styles.summaryText, { color: C.warn }]}>
                                {cluster.missing
                                    ? `This programme needs ${cluster.missing}, which is not on your results.`
                                    : 'Complete your subject grades to calculate cluster points.'}
                            </Text>
                        )
                    )}
                    <Text style={[styles.summaryText, styles.summaryQualify]}>
                        {qualifiedCount > 0
                            ? `You qualify for ${qualifiedCount} of ${rows.length} institutions`
                            : `Your results are below the requirement at all ${rows.length} institutions`}
                        {meanGrade ? ` · mean grade ${meanGrade}` : ''}
                    </Text>
                </View>
            )}

            {isCbc && (
                <Text style={styles.cbcNote}>
                    Entry is decided after your final Senior School exams.
                    These institutions offer this course today.
                </Text>
            )}

            {visible.map(({ institution, check }) => (
                <View key={institution.id} style={styles.item}>
                    <View style={styles.itemIcon}>
                        <Ionicons
                            name={TYPE_ICON[institution.type]}
                            size={18}
                            color={C.accent}
                        />
                    </View>
                    <View style={styles.itemBody}>
                        <Text style={styles.itemName}>{institution.name}</Text>
                        <Text style={styles.itemMeta}>
                            {institution.type} · {institution.county}
                            {check?.cutoff != null
                                ? ` · cut-off ${check.cutoff.toFixed(3)}`
                                : ''}
                        </Text>
                    </View>
                    {check && <QualifyBadge check={check} />}
                </View>
            ))}

            {rows.length > INITIAL_COUNT && (
                <Pressable
                    onPress={() => setExpanded((value) => !value)}
                    style={styles.moreButton}
                    hitSlop={6}
                >
                    <Text style={styles.moreText}>
                        {expanded ? 'Show fewer' : `Show all ${rows.length} institutions`}
                    </Text>
                    <Ionicons
                        name={expanded ? 'chevron-up' : 'chevron-down'}
                        size={15}
                        color={C.accent}
                    />
                </Pressable>
            )}

            <Text style={styles.disclaimer}>
                {details.placement}. Sample listing and sample cut-off points:
                confirm programmes, cut-offs and intakes with KUCCPS or the
                institution.
            </Text>
        </View>
    );
}

function QualifyBadge({ check }: { check: PlacementCheck }) {
    const good = check.qualifies;
    const label = good
        ? 'Qualify'
        : check.margin != null && check.margin < 0
            ? `−${Math.abs(check.margin).toFixed(1)}`
            : 'Below';

    return (
        <View style={[styles.badge, { backgroundColor: good ? C.goodBg : C.warnBg }]}>
            <Ionicons
                name={good ? 'checkmark-circle' : 'alert-circle-outline'}
                size={12}
                color={good ? C.good : C.warn}
            />
            <Text style={[styles.badgeText, { color: good ? C.good : C.warn }]}>
                {label}
            </Text>
        </View>
    );
}

function SectionHeader({ count }: { count: number | null }) {
    return (
        <View style={styles.header}>
            <Ionicons name="business-outline" size={17} color={C.accent} />
            <Text style={styles.headerText}>Where you can study this</Text>
            {count !== null && (
                <View style={styles.countPill}>
                    <Text style={styles.countText}>{count}</Text>
                </View>
            )}
        </View>
    );
}

function Fact({
    icon,
    label,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
}) {
    return (
        <View style={styles.fact}>
            <Ionicons name={icon} size={12} color={C.muted} />
            <Text style={styles.factText}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        marginTop: 16,
        backgroundColor: C.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.border,
        padding: 16,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
    headerText: {
        flex: 1,
        color: C.text,
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
    },
    countPill: {
        backgroundColor: C.raised,
        borderRadius: 10,
        paddingHorizontal: 9,
        paddingVertical: 2,
    },
    countText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
    factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    fact: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: C.raised,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 5,
    },
    factText: { color: C.muted, fontSize: 11, fontFamily: 'Poppins_500Medium' },
    summary: {
        backgroundColor: C.raised,
        borderRadius: 14,
        padding: 13,
        marginBottom: 6,
    },
    summaryLabel: {
        color: C.accent,
        fontSize: 10,
        letterSpacing: 1.2,
        fontFamily: 'Poppins_600SemiBold',
    },
    summaryValue: {
        color: C.text,
        fontSize: 26,
        marginTop: 2,
        fontFamily: 'Poppins_600SemiBold',
    },
    summaryOutOf: { color: C.muted, fontSize: 14, fontFamily: 'Poppins_400Regular' },
    summaryText: {
        color: C.muted,
        fontSize: 11,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
    },
    summaryQualify: { color: C.text, marginTop: 6, fontFamily: 'Poppins_500Medium' },
    cbcNote: {
        color: C.muted,
        fontSize: 11,
        lineHeight: 16,
        marginBottom: 6,
        fontFamily: 'Poppins_400Regular',
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: C.divider,
    },
    itemIcon: {
        width: 36,
        height: 36,
        borderRadius: 11,
        backgroundColor: C.raised,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 11,
    },
    itemBody: { flex: 1, marginRight: 8 },
    itemName: {
        color: C.text,
        fontSize: 13,
        lineHeight: 18,
        fontFamily: 'Poppins_500Medium',
    },
    itemMeta: {
        color: C.muted,
        fontSize: 11,
        marginTop: 1,
        fontFamily: 'Poppins_400Regular',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        borderRadius: 999,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    badgeText: { fontSize: 11, fontFamily: 'Poppins_600SemiBold' },
    moreButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: C.divider,
    },
    moreText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
    noteBox: {
        flexDirection: 'row',
        gap: 10,
        backgroundColor: C.raised,
        borderRadius: 14,
        padding: 12,
    },
    noteText: {
        flex: 1,
        color: C.muted,
        fontSize: 12,
        lineHeight: 18,
        fontFamily: 'Poppins_400Regular',
    },
    disclaimer: {
        color: C.muted,
        fontSize: 10,
        lineHeight: 15,
        marginTop: 8,
        fontFamily: 'Poppins_400Regular',
    },
});
