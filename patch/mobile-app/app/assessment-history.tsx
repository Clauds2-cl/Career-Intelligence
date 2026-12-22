
import React, { useCallback, useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    StatusBar,
    ActivityIndicator,
} from 'react-native';
import { AppBackground } from '../src/ui/kit';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
    AssessmentHistoryItem,
    getAssessmentHistory,
} from './services/api';

const backgroundImage = require('../assets/images/backgrounds/patterns3.jpeg');

const COLORS = {
    background: '#F5F3FA',
    surface: '#FFFFFF',
    surfaceLight: '#F3F1FD',
    teal: '#5B47E0',
    tealLight: '#22A9A2',
    gold: '#D08E00',
    white: '#1E1B2E',
    muted: '#8A869A',
    border: '#ECE9F3',
    onAccent: '#FFFFFF',
};

const HIDDEN_KEYS = [
    'id',
    'cv_id',
    'user_id',
    'created_at',
    'updated_at',
    'model_version',
    'raw_response',
    'success',
];

function humanizeLabel(value: string): string {
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Date unavailable';
    }

    return date.toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatType(value: string): string {
    return humanizeLabel(value);
}

function getAssessmentTitle(item: AssessmentHistoryItem): string {
    const result = item.result_data || {};

    const possibleTitles = [
        result.recommended_career,
        result.recommended_course,
        result.model_prediction,
        result.predicted_career,
        result.predicted_course,
        result.career,
        result.course,
        result.readiness_status,
    ];

    const title = possibleTitles.find(
        value => typeof value === 'string' && value.trim().length > 0,
    );

    return typeof title === 'string'
        ? title
        : formatType(item.assessment_type);
}

function ReadableData({
    data,
}: {
    data: Record<string, unknown>;
}) {
    const renderValue = (value: unknown): React.ReactNode => {
        if (value === null || value === undefined || value === '') {
            return (
                <Text style={styles.dataValue}>
                    Not provided
                </Text>
            );
        }

        if (typeof value === 'boolean') {
            return (
                <Text style={styles.dataValue}>
                    {value ? 'Yes' : 'No'}
                </Text>
            );
        }

        if (Array.isArray(value)) {
            if (value.length === 0) {
                return (
                    <Text style={styles.dataValue}>
                        None identified
                    </Text>
                );
            }

            return (
                <View style={styles.valueList}>
                    {value.map((item, index) => (
                        <View
                            key={index}
                            style={styles.valueListItem}
                        >
                            <Text style={styles.bullet}>â€¢</Text>

                            <View style={{ flex: 1 }}>
                                {typeof item === 'object' && item !== null
                                    ? renderValue(item)
                                    : (
                                        <Text style={styles.dataValue}>
                                            {String(item)}
                                        </Text>
                                    )}
                            </View>
                        </View>
                    ))}
                </View>
            );
        }

        if (typeof value === 'object') {
            const entries = Object.entries(
                value as Record<string, unknown>,
            ).filter(
                ([key]) => !HIDDEN_KEYS.includes(key.toLowerCase()),
            );

            if (entries.length === 0) {
                return (
                    <Text style={styles.dataValue}>
                        No additional details available.
                    </Text>
                );
            }

            return (
                <View style={styles.nestedData}>
                    {entries.map(([key, nestedValue]) => (
                        <View
                            key={key}
                            style={styles.dataRow}
                        >
                            <Text style={styles.dataLabel}>
                                {humanizeLabel(key)}
                            </Text>

                            {renderValue(nestedValue)}
                        </View>
                    ))}
                </View>
            );
        }

        return (
            <Text style={styles.dataValue}>
                {String(value)}
            </Text>
        );
    };

    const entries = Object.entries(data || {}).filter(
        ([key]) => !HIDDEN_KEYS.includes(key.toLowerCase()),
    );

    if (entries.length === 0) {
        return (
            <Text style={styles.emptyData}>
                No additional information available.
            </Text>
        );
    }

    return (
        <View style={styles.readableData}>
            {entries.map(([key, value]) => (
                <View
                    key={key}
                    style={styles.dataRow}
                >
                    <Text style={styles.dataLabel}>
                        {humanizeLabel(key)}
                    </Text>

                    {renderValue(value)}
                </View>
            ))}
        </View>
    );
}

function AssessmentCard({
    item,
    expanded,
    onToggle,
}: {
    item: AssessmentHistoryItem;
    expanded: boolean;
    onToggle: () => void;
}) {
    const title = getAssessmentTitle(item);

    return (
        <View style={styles.assessmentCard}>
            <Pressable
                onPress={onToggle}
                style={({ pressed }) => [
                    styles.assessmentHeader,
                    pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`View details for ${title}`}
                accessibilityState={{ expanded }}
            >
                <View style={styles.assessmentIcon}>
                    <Ionicons
                        name="document-text-outline"
                        size={21}
                        color={COLORS.tealLight}
                    />
                </View>

                <View style={styles.assessmentInfo}>
                    <Text style={styles.assessmentTitle}>
                        {title}
                    </Text>

                    <Text style={styles.assessmentType}>
                        {formatType(item.assessment_type)}
                    </Text>

                    <Text style={styles.assessmentDate}>
                        {formatDate(item.created_at)}
                    </Text>

                    {item.cv_analysis?.filename ? (
                        <Text style={styles.cvFilename}>
                            CV: {item.cv_analysis.filename}
                        </Text>
                    ) : null}
                </View>

                <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={COLORS.tealLight}
                />
            </Pressable>

            {expanded && (
                <View style={styles.detailsContainer}>
                    <Text style={styles.detailsHeading}>
                        Assessment results
                    </Text>

                    <Text style={styles.detailsLabel}>
                        RESULTS
                    </Text>

                    <ReadableData
                        data={item.result_data || {}}
                    />

                    <View style={styles.detailsDivider} />

                    <Text style={styles.detailsLabel}>
                        ASSESSMENT INFORMATION
                    </Text>

                    <ReadableData
                        data={item.input_data || {}}
                    />

                    {item.cv_analysis ? (
                        <>
                            <View style={styles.detailsDivider} />

                            <Text style={styles.detailsLabel}>
                                ASSOCIATED CV
                            </Text>

                            <Text style={styles.dataValue}>
                                {item.cv_analysis.filename}
                            </Text>

                            <Text style={styles.cvStatus}>
                                Status: {humanizeLabel(item.cv_analysis.status)}
                            </Text>
                        </>
                    ) : null}
                </View>
            )}
        </View>
    );
}

export default function AssessmentHistoryScreen() {
    const [history, setHistory] = useState<AssessmentHistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const loadHistory = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError('');

            const response = await getAssessmentHistory();

            setHistory(
                Array.isArray(response.results)
                    ? response.results
                    : Array.isArray((response as any).history)
                        ? (response as any).history
                        : [],
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to retrieve your assessment history.',
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadHistory();
        }, 0);

        return () => clearTimeout(timer);
    }, [loadHistory]);

    const toggleDetails = (id: number) => {
        setExpandedId(current => current === id ? null : id);
    };

    return (
        <AppBackground
            source={backgroundImage}
            style={styles.background}
            resizeMode="cover"
        >
            <View style={styles.overlay}>
                <StatusBar
                    barStyle="dark-content"
                    backgroundColor={COLORS.background}
                />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <Pressable
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={20}
                            color={COLORS.white}
                        />

                        <Text style={styles.backText}>
                            Dashboard
                        </Text>
                    </Pressable>

                    <Text style={styles.eyebrow}>
                        YOUR PROGRESS
                    </Text>

                    <Text style={styles.title}>
                        Assessment history
                    </Text>

                    <Text style={styles.subtitle}>
                        Review your previous career, course and skills
                        assessments, including their results and the
                        information used to generate them.
                    </Text>

                    <View style={styles.summaryCard}>
                        <View>
                            <Text style={styles.summaryLabel}>
                                SAVED ASSESSMENTS
                            </Text>

                            <Text style={styles.summaryCount}>
                                {history.length}
                            </Text>
                        </View>

                        <Ionicons
                            name="time-outline"
                            size={34}
                            color={COLORS.gold}
                        />
                    </View>

                    <View style={styles.listHeader}>
                        <Text style={styles.sectionTitle}>
                            Previous assessments
                        </Text>

                        <Pressable
                            onPress={() => void loadHistory(true)}
                            disabled={refreshing || loading}
                            style={styles.refreshButton}
                        >
                            {refreshing ? (
                                <ActivityIndicator
                                    size="small"
                                    color={COLORS.tealLight}
                                />
                            ) : (
                                <Ionicons
                                    name="refresh-outline"
                                    size={17}
                                    color={COLORS.tealLight}
                                />
                            )}

                            <Text style={styles.refreshText}>
                                Refresh
                            </Text>
                        </Pressable>
                    </View>

                    {loading ? (
                        <View style={styles.messageCard}>
                            <ActivityIndicator
                                size="large"
                                color={COLORS.tealLight}
                            />

                            <Text style={styles.messageText}>
                                Loading your assessment history...
                            </Text>
                        </View>
                    ) : error ? (
                        <View style={styles.messageCard}>
                            <Ionicons
                                name="alert-circle-outline"
                                size={28}
                                color={COLORS.gold}
                            />

                            <Text style={styles.messageText}>
                                {error}
                            </Text>

                            <Pressable
                                style={styles.retryButton}
                                onPress={() => void loadHistory()}
                            >
                                <Text style={styles.retryText}>
                                    Try again
                                </Text>
                            </Pressable>
                        </View>
                    ) : history.length === 0 ? (
                        <View style={styles.messageCard}>
                            <Ionicons
                                name="folder-open-outline"
                                size={34}
                                color={COLORS.tealLight}
                            />

                            <Text style={styles.emptyTitle}>
                                No assessments yet
                            </Text>

                            <Text style={styles.messageText}>
                                Your completed assessments will appear
                                here once they have been saved successfully.
                            </Text>

                            <Pressable
                                style={styles.retryButton}
                                onPress={() => router.push('/onboarding/recommendation')}
                            >
                                <Text style={styles.retryText}>
                                    Start an assessment
                                </Text>
                            </Pressable>
                        </View>
                    ) : (
                        <>
                            <Text style={styles.resultsCount}>
                                Showing {history.length} saved assessment
                                {history.length === 1 ? '' : 's'}
                            </Text>

                            {history.map(item => (
                                <AssessmentCard
                                    key={item.id}
                                    item={item}
                                    expanded={expandedId === item.id}
                                    onToggle={() => toggleDetails(item.id)}
                                />
                            ))}
                        </>
                    )}

                    <View style={styles.noteCard}>
                        <Ionicons
                            name="information-circle-outline"
                            size={19}
                            color={COLORS.tealLight}
                        />

                        <Text style={styles.noteText}>
                            Your history displays assessments saved to
                            your account. If an assessment is missing,
                            it may not have been recorded by the backend.
                        </Text>
                    </View>
                </ScrollView>
            </View>
        </AppBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
        backgroundColor: COLORS.background,
    },

    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
    },

    content: {
        paddingHorizontal: 19,
        paddingTop: 22,
        paddingBottom: 40,
    },

    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        marginBottom: 30,
    },

    backText: {
        color: COLORS.white,
        fontSize: 13,
        fontWeight: '600',
    },

    eyebrow: {
        color: COLORS.gold,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.5,
        marginBottom: 9,
    },

    title: {
        color: COLORS.white,
        fontSize: 26,
        fontWeight: '800',
        marginBottom: 9,
    },

    subtitle: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 21,
        marginBottom: 22,
    },

    summaryCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 17,
        padding: 19,
        borderWidth: 1,
        borderColor: COLORS.border,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 27,
    },

    summaryLabel: {
        color: COLORS.muted,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 7,
    },

    summaryCount: {
        color: COLORS.white,
        fontSize: 30,
        fontWeight: '800',
    },

    listHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 13,
    },

    sectionTitle: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '800',
    },

    refreshButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 7,
    },

    refreshText: {
        color: COLORS.tealLight,
        fontSize: 12,
        fontWeight: '700',
    },

    resultsCount: {
        color: COLORS.muted,
        fontSize: 11,
        marginBottom: 12,
    },

    assessmentCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 12,
        overflow: 'hidden',
    },

    assessmentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        gap: 12,
    },

    assessmentIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },

    assessmentInfo: {
        flex: 1,
    },

    assessmentTitle: {
        color: COLORS.white,
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 5,
    },

    assessmentType: {
        color: COLORS.gold,
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 5,
    },

    assessmentDate: {
        color: COLORS.muted,
        fontSize: 11,
    },

    cvFilename: {
        color: COLORS.tealLight,
        fontSize: 10,
        marginTop: 5,
    },

    detailsContainer: {
        padding: 15,
        paddingTop: 13,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        backgroundColor: '#F7F6FB',
    },

    detailsHeading: {
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '800',
        marginBottom: 17,
    },

    detailsLabel: {
        color: COLORS.gold,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
        marginBottom: 12,
    },

    readableData: {
        gap: 13,
    },

    dataRow: {
        marginBottom: 10,
    },

    dataLabel: {
        color: COLORS.muted,
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 5,
    },

    dataValue: {
        color: COLORS.white,
        fontSize: 12,
        lineHeight: 19,
    },

    emptyData: {
        color: COLORS.muted,
        fontSize: 12,
        lineHeight: 19,
    },

    nestedData: {
        backgroundColor: COLORS.surfaceLight,
        padding: 11,
        borderRadius: 9,
        marginTop: 5,
    },

    valueList: {
        gap: 7,
        marginTop: 3,
    },

    valueListItem: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'flex-start',
    },

    bullet: {
        color: COLORS.gold,
        fontSize: 14,
    },

    detailsDivider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 17,
    },

    cvStatus: {
        color: COLORS.muted,
        fontSize: 11,
        marginTop: 6,
    },

    messageCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 15,
        padding: 22,
        borderWidth: 1,
        borderColor: COLORS.border,
        alignItems: 'center',
        gap: 12,
    },

    messageText: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 20,
        textAlign: 'center',
    },

    emptyTitle: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '800',
    },

    retryButton: {
        backgroundColor: COLORS.teal,
        borderRadius: 9,
        paddingVertical: 11,
        paddingHorizontal: 17,
        marginTop: 5,
    },

    retryText: {
        color: COLORS.white,
        fontSize: 12,
        fontWeight: '800',
    },

    noteCard: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderRadius: 13,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: COLORS.border,
        marginTop: 20,
    },

    noteText: {
        flex: 1,
        color: COLORS.muted,
        fontSize: 10,
        lineHeight: 16,
    },

    pressed: {
        opacity: 0.75,
    },
});


