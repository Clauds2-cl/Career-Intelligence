import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
    getProgrammes,
    AdmissionsProgramme,
} from '../../app/services/api';
import InstitutionList from './InstitutionList';

type Props = {
    initialQuery?: string;
    kcseGrades?: Record<string, string>;
    certificateMeanGrade?: string;
    isCbc?: boolean;
};

const PAGE_SIZE = 50;

export default function CourseSearch({
    kcseGrades,
    certificateMeanGrade,
    isCbc,
    initialQuery,
}: Props) {
    const [query, setQuery] = useState(initialQuery ?? '');
    const [programmes, setProgrammes] = useState<AdmissionsProgramme[]>([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        const timer = setTimeout(async () => {
            setLoading(true);
            setError('');
            setPage(1);
            setSelected(null);

            try {
                const response = await getProgrammes(query, 1, PAGE_SIZE);

                if (!active) return;

                setProgrammes(response.results ?? []);
                setTotal(response.count ?? 0);
            } catch (err) {
                if (!active) return;
                setProgrammes([]);
                setTotal(0);
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load programme records.',
                );
            } finally {
                if (active) setLoading(false);
            }
        }, 350);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [query]);

    async function loadMore() {
        if (loadingMore || programmes.length >= total) return;

        setLoadingMore(true);
        setError('');

        try {
            const nextPage = page + 1;
            const response = await getProgrammes(query, nextPage, PAGE_SIZE);

            setProgrammes(current => {
                const existing = new Set(current.map(item => item.course_code));
                return [
                    ...current,
                    ...(response.results ?? []).filter(
                        item => !existing.has(item.course_code),
                    ),
                ];
            });

            setPage(nextPage);
            setTotal(response.count ?? total);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to load more programmes.',
            );
        } finally {
            setLoadingMore(false);
        }
    }

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={styles.headerIcon}>
                    <Ionicons name="search" size={18} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Find an institution programme</Text>
                    <Text style={styles.subtitle}>
                        Search verified programme records and see
                        the institutions listed for each programme.
                    </Text>
                </View>
            </View>

            <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={C.muted} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search course name or programme code"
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

            <Text style={styles.source}>
                Sources: TVETA and additional official programme records
            </Text>

            {loading && (
                <View style={styles.status}>
                    <ActivityIndicator color={C.accent} />
                    <Text style={styles.statusText}>Loading official programmes…</Text>
                </View>
            )}

            {!loading && !!error && (
                <View style={styles.messageBox}>
                    <Text style={styles.error}>{error}</Text>
                    <Pressable onPress={() => setQuery(value => value + ' ')}>
                        <Text style={styles.retry}>Retry search</Text>
                    </Pressable>
                </View>
            )}

            {!loading && !error && programmes.length === 0 && (
                <Text style={styles.empty}>
                    No programme records match this search. Try another
                    course name or programme code.
                </Text>
            )}

            {!loading && !error && programmes.length > 0 && (
                <>
                    <Text style={styles.resultCount}>
                        Showing {programmes.length} of {total} matching programme records
                    </Text>

                    {programmes.map(programme => (
                        <View key={programme.course_code} style={styles.rowWrap}>
                            <Pressable
                                onPress={() =>
                                    setSelected(
                                        selected === programme.course_code
                                            ? null
                                            : programme.course_code,
                                    )
                                }
                                style={styles.row}
                            >
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.course}>
                                        {programme.course_name}
                                    </Text>
                                    <Text style={styles.detail}>
                                        Code: {programme.course_code}
                                        {'  ·  '}
                                        {programme.qualification_level || 'Level not stated'}
                                    </Text>
                                    <Text style={styles.detail}>
                                        {programme.institution_count} listed institution(s) · {programme.sector || 'TVET'}
                                    </Text>
                                </View>

                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>
                                        Eligibility unverified
                                    </Text>
                                </View>

                                <Ionicons
                                    name={
                                        selected === programme.course_code
                                            ? 'chevron-up'
                                            : 'chevron-down'
                                    }
                                    size={17}
                                    color={C.muted}
                                />
                            </Pressable>

                            {selected === programme.course_code && (
                                <InstitutionList
                                    programme={programme}
                                    kcseGrades={kcseGrades}
                                    certificateMeanGrade={certificateMeanGrade}
                                    isCbc={isCbc}
                                />
                            )}
                        </View>
                    ))}

                    {programmes.length < total && (
                        <Pressable
                            onPress={loadMore}
                            disabled={loadingMore}
                            style={styles.more}
                        >
                            {loadingMore ? (
                                <ActivityIndicator color={C.accent} />
                            ) : (
                                <Text style={styles.moreText}>
                                    Load more programmes
                                </Text>
                            )}
                        </Pressable>
                    )}
                </>
            )}

            <Text style={styles.disclaimer}>
                A source listing confirms only the information recorded for that programme.
                It does not confirm your personal KCSE admission eligibility.
                Check current entry requirements with the institution before applying.
            </Text>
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
    source: { color: C.muted, fontSize: 10, marginTop: 9, fontFamily: 'Poppins_400Regular' },
    status: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 18 },
    statusText: { color: C.muted, fontSize: 12, fontFamily: 'Poppins_400Regular' },
    messageBox: { paddingVertical: 12 },
    error: { color: C.bad, fontSize: 12, lineHeight: 18 },
    retry: { color: C.accent, marginTop: 8, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
    empty: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 12, fontFamily: 'Poppins_400Regular' },
    resultCount: { color: C.muted, fontSize: 10, marginVertical: 10, fontFamily: 'Poppins_400Regular' },
    rowWrap: { borderTopWidth: 1, borderTopColor: '#ECE9F3' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
    course: { color: C.text, fontSize: 13, lineHeight: 18, fontFamily: 'Poppins_500Medium' },
    detail: { color: C.muted, fontSize: 10, marginTop: 2, fontFamily: 'Poppins_400Regular' },
    badge: { borderWidth: 1, borderColor: '#B46514', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 3 },
    badgeText: { color: '#B46514', fontSize: 9, fontFamily: 'Poppins_600SemiBold' },
    more: { paddingTop: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#ECE9F3' },
    moreText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },
    disclaimer: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 12, fontFamily: 'Poppins_400Regular' },
});
