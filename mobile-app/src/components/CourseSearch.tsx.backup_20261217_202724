// "Can I get into this course?" — search any course the app knows about and,
// for KCSE learners, see straight away whether their results qualify.

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
    checkCourseQualification,
    courseLevel,
    searchCourses,
} from '../constants/courseSearch';
import { LEVEL_DETAILS, StudyLevel } from '../constants/kenyanInstitutions';
import InstitutionList from './InstitutionList';

type Props = {
    /** Search text to start with (e.g. from a tapped course card). */
    initialQuery?: string;
    /** KCSE subject grades; leave out for CBC learners. */
    kcseGrades?: Record<string, string>;
    certificateMeanGrade?: string;
    isCbc?: boolean;
};

const LEVELS: { id: StudyLevel | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'degree', label: 'Degree' },
    { id: 'diploma', label: 'Diploma' },
    { id: 'certificate', label: 'Certificate' },
    { id: 'artisan', label: 'Artisan' },
];

const PAGE = 6;

export default function CourseSearch({ kcseGrades, certificateMeanGrade, isCbc, initialQuery }: Props) {
    const [query, setQuery] = useState(initialQuery ?? '');
    const [level, setLevel] = useState<StudyLevel | 'all'>('all');
    const [selected, setSelected] = useState<string | null>(null);
    const [limit, setLimit] = useState(PAGE);

    const results = useMemo(() => searchCourses(query, level), [query, level]);
    const visible = results.slice(0, limit);

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={styles.headerIcon}>
                    <Ionicons name="search" size={18} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Can I get into…?</Text>
                    <Text style={styles.subtitle}>
                        {kcseGrades
                            ? 'Search any course to check it against your KCSE results.'
                            : 'Search any course to see its level and where it is offered.'}
                    </Text>
                </View>
            </View>

            <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={C.muted} />
                <TextInput
                    value={query}
                    onChangeText={(text) => {
                        setQuery(text);
                        setLimit(PAGE);
                    }}
                    placeholder="e.g. nursing, law, computer science"
                    placeholderTextColor={C.muted}
                    style={styles.input}
                    returnKeyType="search"
                    autoCorrect={false}
                />
                {query !== '' && (
                    <Pressable onPress={() => setQuery('')} hitSlop={8}>
                        <Ionicons name="close-circle" size={18} color={C.muted} />
                    </Pressable>
                )}
            </View>

            <View style={styles.levels}>
                {LEVELS.map((item) => (
                    <Pressable
                        key={item.id}
                        onPress={() => {
                            setLevel(item.id);
                            setLimit(PAGE);
                        }}
                        style={[styles.levelChip, level === item.id && styles.levelChipOn]}
                    >
                        <Text style={[styles.levelText, level === item.id && styles.levelTextOn]}>
                            {item.label}
                        </Text>
                    </Pressable>
                ))}
            </View>

            {results.length === 0 ? (
                <Text style={styles.empty}>
                    No course matches “{query}”. Try a shorter word such as “nurs” or “engin”.
                </Text>
            ) : (
                visible.map((course) => (
                    <CourseRow
                        key={course}
                        course={course}
                        open={selected === course}
                        onPress={() => setSelected(selected === course ? null : course)}
                        kcseGrades={kcseGrades}
                        certificateMeanGrade={certificateMeanGrade}
                        isCbc={isCbc}
                    />
                ))
            )}

            {results.length > limit && (
                <Pressable onPress={() => setLimit(limit + PAGE)} style={styles.more}>
                    <Text style={styles.moreText}>
                        Show more ({results.length - limit} left)
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

function CourseRow({
    course,
    open,
    onPress,
    kcseGrades,
    certificateMeanGrade,
    isCbc,
}: {
    course: string;
    open: boolean;
    onPress: () => void;
    kcseGrades?: Record<string, string>;
    certificateMeanGrade?: string;
    isCbc?: boolean;
}) {
    const check = useMemo(
        () => (kcseGrades ? checkCourseQualification(course, kcseGrades, certificateMeanGrade) : null),
        [course, kcseGrades, certificateMeanGrade],
    );
    const level = courseLevel(course);

    const badge = check
        ? check.verdict === 'yes'
            ? { text: `Qualify · ${check.qualifyingInstitutions}/${check.totalInstitutions}`, color: C.good }
            : check.verdict === 'close'
              ? { text: 'Very close', color: C.warn }
              : { text: 'Not yet', color: C.bad }
        : null;

    let detail = LEVEL_DETAILS[level].label;
    if (check?.cluster?.eligible) detail += ` · your cluster points ${check.cluster.points.toFixed(1)}`;
    else if (check && level === 'degree' && check.cluster && !check.cluster.eligible)
        detail += check.cluster.missing ? ` · needs ${check.cluster.missing}` : '';
    else if (check) detail += ` · minimum ${check.minimumMeanGrade}, you have ${check.meanGrade ?? '—'}`;

    return (
        <View style={styles.rowWrap}>
            <Pressable onPress={onPress} style={styles.row}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.course}>{course}</Text>
                    <Text style={styles.detail}>{detail}</Text>
                </View>
                {badge && (
                    <View style={[styles.badge, { borderColor: badge.color }]}>
                        <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
                    </View>
                )}
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={17} color={C.muted} />
            </Pressable>
            {open && (
                <InstitutionList
                    course={course}
                    kcseGrades={kcseGrades}
                    certificateMeanGrade={certificateMeanGrade}
                    isCbc={isCbc}
                />
            )}
        </View>
    );
}

const C = {
    card: '#FFFFFF',
    border: '#ECE9F3',
    raised: '#F7F6FB',
    text: '#1E1B2E',
    body: '#4C4860',
    muted: '#8A869A',
    accent: '#5B47E0',
    good: '#14855F',
    warn: '#B46514',
    bad: '#E0574A',
};

const styles = StyleSheet.create({
    card: {
        marginTop: 16,
        backgroundColor: C.card,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: C.border,
        padding: 16,
    },
    header: { flexDirection: 'row', gap: 11, alignItems: 'center', marginBottom: 12 },
    headerIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: C.raised,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { color: C.text, fontSize: 16, fontFamily: 'Poppins_600SemiBold' },
    subtitle: { color: C.muted, fontSize: 11, lineHeight: 16, fontFamily: 'Poppins_400Regular' },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: C.raised,
        borderRadius: 14,
        paddingHorizontal: 12,
        height: 46,
    },
    input: { flex: 1, color: C.text, fontSize: 13, fontFamily: 'Poppins_400Regular' },
    levels: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, marginBottom: 6 },
    levelChip: {
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: C.border,
    },
    levelChipOn: { backgroundColor: '#5B47E0', borderColor: '#5B47E0' },
    levelText: { color: C.body, fontSize: 11, fontFamily: 'Poppins_500Medium' },
    levelTextOn: { color: '#FFFFFF' },
    empty: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 10, fontFamily: 'Poppins_400Regular' },
    rowWrap: { borderTopWidth: 1, borderTopColor: '#ECE9F3' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
    course: { color: C.text, fontSize: 13, lineHeight: 18, fontFamily: 'Poppins_500Medium' },
    detail: { color: C.muted, fontSize: 10.5, marginTop: 2, fontFamily: 'Poppins_400Regular' },
    badge: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 3 },
    badgeText: { fontSize: 10, fontFamily: 'Poppins_600SemiBold' },
    more: { paddingTop: 10, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#ECE9F3' },
    moreText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
});
