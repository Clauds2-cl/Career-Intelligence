import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { AppBackground } from '../../src/ui/kit';
import { Photo } from '../../src/ui/photo';
import { photoForField } from '../../src/ui/photos';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useOnboarding } from '../../src/context/OnboardingContext';
import { API_BASE_URL, getStoredToken } from '../services/api';
import InstitutionList from '../../src/components/InstitutionList';
import {
    cbcToModelInputs,
    cleanKcseGrades,
    kcseToModelInputs,
} from '../../src/constants/kenyanGrading';
import { gradients } from '../../src/constants/designSystem';


type RecommendationPayload = Record<string, string | number>;

type CareerResponse = {
    recommended_career?: string;
    model_prediction?: string;
    cv_evidence_assessment?: Record<string, unknown>;
    recommendation_method?: string;
    interpretation_note?: string;
};

function getText(value: unknown): string {
    if (value === null || value === undefined) return '';
    return String(value).trim();
}

function requireText(value: unknown, fieldLabel: string): string {
    const result = getText(value);

    if (!result) {
        throw new Error(
            `${fieldLabel} is missing. Please return to the academic screen and complete it.`,
        );
    }

    return result;
}

function requireScore(
    value: unknown,
    fieldLabel: string,
    minimum: number,
    maximum: number,
): number {
    const text = getText(value);
    const score = Number(text);

    if (!text || !Number.isFinite(score) || score < minimum || score > maximum) {
        throw new Error(
            `${fieldLabel} must be a number between ${minimum} and ${maximum}. Please return to the academic screen and correct it.`,
        );
    }

    return score;
}

function getDatasetYear(value: unknown): number {
    const yearMap: Record<string, number> = {
        'Year 1': 1, 'Year 2': 2, 'Year 3': 3, 'Year 4+': 4,
        '1': 1, '2': 2, '3': 3, '4': 4,
    };

    const mappedYear = yearMap[getText(value)];

    if (!mappedYear) {
        throw new Error(
            'Your year of study is missing or invalid. Please return to the academic screen and select your year.',
        );
    }

    return mappedYear;
}

function formatDegreeClassification(value: string): string {
    const classifications: Record<string, string> = {
        'First Class': 'First Class Honours',
        'Second Class Upper': 'Second Class Honours (Upper Division)',
        'Second Class Lower': 'Second Class Honours (Lower Division)',
    };

    return classifications[value] || value;
}

export default function RecommendationScreen() {
    const router = useRouter();

    const {
        journey,
        academic,
        personality,
        personalityAnswers,
        cvId,
        setRecommendedCourse,
        setCareerRecommendation,
    } = useOnboarding();

    const isCourseRecommendation =
        journey === 'after-cbc' || journey === 'after-kcse';

    const selectedTraits =
        personalityAnswers?.personality_traits?.length
            ? personalityAnswers.personality_traits
            : personality;

    const primaryPersonality =
        personalityAnswers?.primary_personality?.[0] ||
        selectedTraits?.[0] ||
        '';

    const [recommendation, setRecommendation] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [cvEvidence, setCvEvidence] =
        useState<Record<string, unknown> | null>(null);
    const [interpretationNote, setInterpretationNote] = useState('');

    const generateRecommendation = useCallback(async () => {
        setLoading(true);
        setError('');
        setRecommendation('');
        setCvEvidence(null);
        setInterpretationNote('');

        try {
            if (!journey) {
                throw new Error(
                    'Your education journey is missing. Please return and select your journey.',
                );
            }

            if (!primaryPersonality) {
                throw new Error(
                    'Your primary personality trait is missing. Please return to the personality screen and complete it.',
                );
            }

            let endpoint: string;
            let payload: RecommendationPayload;

            if (isCourseRecommendation) {
                endpoint = '/api/recommendations/course/';

                const isCbc = journey === 'after-cbc';

                // Real results are converted into the model's inputs here.
                const modelInputs = isCbc
                    ? cbcToModelInputs(academic.cbcLevels)
                    : kcseToModelInputs(
                        academic.kcseSubjectGrades,
                        academic.kcseMeanGrade,
                    );

                if (!modelInputs) {
                    throw new Error(
                        isCbc
                            ? 'Your KJSEA performance levels are incomplete. Please return to the academic screen and add a level for every learning area.'
                            : 'Your KCSE subject grades are incomplete. Please return to the academic screen and add the grades on your certificate.',
                    );
                }

                const interestArea = requireText(
                    academic.interestArea,
                    'Area of interest',
                );

                const communication = requireScore(
                    academic.communication, 'Communication rating', 3, 10,
                );

                const problemSolving = requireScore(
                    academic.problemSolving, 'Problem-solving rating', 3, 10,
                );

                payload = {
                    Education_Level: isCbc ? 'CBC' : 'KCSE',
                    ...modelInputs,
                    Interest_Area: interestArea,
                    Personality: primaryPersonality,
                    Communication: communication,
                    Problem_Solving: problemSolving,
                };

            } else {
                endpoint = '/api/recommendations/career-with-cv/';

                if (!cvId) {
                    throw new Error(
                        'Your uploaded CV could not be found. Please return to the CV upload screen and upload your CV again.',
                    );
                }

                const course = requireText(
                    academic.currentCourse || academic.completedCourse,
                    'Course / programme',
                );
                const year = getDatasetYear(academic.yearOfStudy);
                const classification = formatDegreeClassification(
                    requireText(academic.degreeClassification, 'Degree classification'),
                );
                const interestArea = requireText(academic.interestArea, 'Area of interest');
                const communication = requireScore(academic.communication, 'Communication score', 1, 10);
                const leadership = requireScore(academic.leadership, 'Leadership score', 1, 10);
                const problemSolving = requireScore(academic.problemSolving, 'Problem-solving score', 1, 10);

                payload = {
                    Current_Course: course,
                    Year: year,
                    Degree_Classification: classification,
                    Interest_Area: interestArea,
                    Personality: primaryPersonality,
                    Communication: communication,
                    Leadership: leadership,
                    Problem_Solving: problemSolving,
                    cv_id: cvId,
                };
            }

            const token = await getStoredToken();

            if (!token) {
                throw new Error('Your session has expired. Please log in again.');
            }

            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    Authorization: `Token ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const responseText = await response.text();
            let data: Record<string, unknown> = {};

            if (responseText) {
                try {
                    data = JSON.parse(responseText) as Record<string, unknown>;
                } catch {
                    throw new Error(
                        'The recommendation server returned an unreadable response. Please check that the backend is running and returning JSON.',
                    );
                }
            }

            if (!response.ok) {
                const missingFields = Array.isArray(data.missing_fields)
                    ? data.missing_fields.join(', ')
                    : '';
                const serverMessage =
                    getText(data.error) || getText(data.message) || getText(data.detail);

                throw new Error(
                    missingFields
                        ? `${serverMessage || 'Required fields are missing'}: ${missingFields}`
                        : serverMessage ||
                              `The recommendation request failed with status ${response.status}.`,
                );
            }

            let result: string;

            if (isCourseRecommendation) {
                result = getText(data.recommended_course);

                if (!result) {
                    throw new Error('The course recommendation service returned no prediction.');
                }

                setRecommendedCourse(result);
            } else {
                const careerData = data as CareerResponse;
                result = getText(careerData.recommended_career);

                if (!result) {
                    throw new Error('The career recommendation service returned no prediction.');
                }

                const evidence = careerData.cv_evidence_assessment || null;

                setCareerRecommendation({
                    recommended_career: result,
                    model_prediction: getText(careerData.model_prediction) || result,
                    cv_evidence_assessment: evidence || undefined,
                    recommendation_method: careerData.recommendation_method,
                    interpretation_note: careerData.interpretation_note,
                });

                setCvEvidence(evidence);
                setInterpretationNote(getText(careerData.interpretation_note));
            }

            setRecommendation(result);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Something went wrong. Please try again.',
            );
        } finally {
            setLoading(false);
        }
    }, [
        academic,
        journey,
        isCourseRecommendation,
        primaryPersonality,
        cvId,
        setRecommendedCourse,
        setCareerRecommendation,
    ]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void generateRecommendation();
        }, 0);

        return () => clearTimeout(timer);
    }, [generateRecommendation]);

    const continueToNextStep = () => {
        router.replace(isCourseRecommendation ? '/(tabs)' : '/onboarding/skill-gap');
    };

    const changeJourney = () => router.push('/onboarding/journey');

    const evidenceSummary =
        cvEvidence?.summary && typeof cvEvidence.summary === 'object'
            ? (cvEvidence.summary as Record<string, unknown>)
            : null;

    const demonstratedCount = getText(evidenceSummary?.demonstrated_skills);
    const notEvidencedCount = getText(evidenceSummary?.skills_not_evidenced);
    const ready = !loading && !error && recommendation !== '';
    const kcseGrades =
        journey === 'after-kcse'
            ? cleanKcseGrades(academic.kcseSubjectGrades)
            : undefined;

    return (
        <AppBackground>
            <View style={styles.overlay}>
                <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.topRow}>
                            <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
                                <Ionicons name="chevron-back" size={20} color={C.text} />
                            </Pressable>
                            <Pressable onPress={changeJourney} style={styles.journeyButton} hitSlop={6}>
                                <Ionicons name="swap-horizontal" size={15} color={C.accent} />
                                <Text style={styles.journeyButtonText}>Change journey</Text>
                            </Pressable>
                        </View>

                        <Photo photo={photoForField(recommendation)} height={160} style={{ marginBottom: 16 }} />
                        <Text style={styles.smallTitle}>YOUR RECOMMENDATION</Text>
                        <Text style={styles.heading}>
                            Discover your best{' '}
                            <Text style={styles.headingAccent}>
                                {isCourseRecommendation ? 'course path' : 'career path'}
                            </Text>
                        </Text>
                        <Text style={styles.subtitle}>
                            Based on your results, interests and personality.
                        </Text>

                        <View style={styles.recommendationCard}>
                            <View style={styles.iconCircle}>
                                <Ionicons
                                    name={isCourseRecommendation ? 'school-outline' : 'briefcase-outline'}
                                    size={29}
                                    color="#5B47E0"
                                />
                            </View>
                            <Text style={styles.cardLabel}>
                                {isCourseRecommendation ? 'COURSE RECOMMENDATION' : 'CAREER RECOMMENDATION'}
                            </Text>

                            {loading ? (
                                <View style={styles.loadingContainer}>
                                    <ActivityIndicator size="large" color={C.accent} />
                                    <Text style={styles.loadingText}>Analysing your profile…</Text>
                                </View>
                            ) : error ? (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="alert-circle-outline" size={28} color="#E0574A" />
                                    <Text style={styles.errorTitle}>Recommendation unavailable</Text>
                                    <Text style={styles.errorText}>{error}</Text>
                                    <Pressable style={styles.retryButton} onPress={generateRecommendation}>
                                        <Ionicons name="refresh" size={17} color="#FFFFFF" />
                                        <Text style={styles.retryText}>Try again</Text>
                                    </Pressable>
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.recommendationTitle}>{recommendation}</Text>
                                    <Text style={styles.explanation}>
                                        {isCourseRecommendation
                                            ? 'Generated by the course recommendation model from your results and profile.'
                                            : 'Generated by the career model. Your CV was assessed separately for skills evidence.'}
                                    </Text>
                                </>
                            )}
                        </View>

                        {/* Institutions appear directly under the recommended course. */}
                        {ready && isCourseRecommendation && (
                            <InstitutionList
                                course={recommendation}
                                kcseGrades={kcseGrades}
                                certificateMeanGrade={getText(academic.kcseMeanGrade)}
                                isCbc={journey === 'after-cbc'}
                            />
                        )}

                        {ready && !isCourseRecommendation && cvEvidence && (
                            <View style={styles.card}>
                                <Text style={styles.cardTitle}>CV evidence assessment</Text>
                                <EvidenceRow
                                    icon="checkmark-circle-outline"
                                    tint="#14855F"
                                    label="Demonstrated in your CV"
                                    value={demonstratedCount || 'See assessment'}
                                />
                                <View style={styles.divider} />
                                <EvidenceRow
                                    icon="document-text-outline"
                                    tint="#B46514"
                                    label="Not evidenced in your CV"
                                    value={notEvidencedCount || 'See assessment'}
                                />
                                <Text style={styles.smallNote}>
                                    A skill not evidenced in your CV does not mean you lack it.
                                    It may just need to be demonstrated more clearly.
                                </Text>
                            </View>
                        )}

                        {interpretationNote !== '' && ready && (
                            <View style={styles.noteCard}>
                                <Ionicons name="information-circle-outline" size={20} color={C.accent} />
                                <Text style={styles.noteText}>{interpretationNote}</Text>
                            </View>
                        )}

                        {ready && (
                            <Pressable
                                onPress={continueToNextStep}
                                style={({ pressed }) => [styles.ctaWrap, pressed && { opacity: 0.85 }]}
                            >
                                <LinearGradient
                                    colors={gradients.brand}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.cta}
                                >
                                    <Text style={styles.ctaText}>
                                        {isCourseRecommendation
                                            ? 'Continue to dashboard'
                                            : 'Continue to skill assessment'}
                                    </Text>
                                    <View style={styles.ctaArrow}>
                                        <Ionicons name="arrow-forward" size={18} color="#6247D5" />
                                    </View>
                                </LinearGradient>
                            </Pressable>
                        )}
                    </ScrollView>
                </SafeAreaView>
            </View>
        </AppBackground>
    );
}

function EvidenceRow({
    icon,
    tint,
    label,
    value,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    tint: string;
    label: string;
    value: string;
}) {
    return (
        <View style={styles.evidenceRow}>
            <View style={styles.evidenceIcon}>
                <Ionicons name={icon} size={21} color={tint} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.evidenceLabel}>{label}</Text>
                <Text style={styles.evidenceValue}>{value}</Text>
            </View>
        </View>
    );
}

// Dark theme (the app's original recommendation colours).
const C = {
    card: '#FFFFFF',
    border: '#ECE9F3',
    raised: '#F7F6FB',
    divider: '#ECE9F3',
    text: '#1E1B2E',
    body: '#4C4860',
    muted: '#8A869A',
    accent: '#5B47E0',
};

const styles = StyleSheet.create({
    background: { flex: 1, width: '100%', height: '100%' },
    overlay: { flex: 1, backgroundColor: 'transparent' },
    scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },

    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 22,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#ECE9F3',
        alignItems: 'center',
        justifyContent: 'center',
    },
    journeyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 999,
        paddingHorizontal: 13,
        paddingVertical: 8,
    },
    journeyButtonText: { color: C.accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' },

    smallTitle: {
        fontSize: 11,
        letterSpacing: 1.5,
        color: C.accent,
        marginBottom: 8,
        fontFamily: 'Poppins_600SemiBold',
    },
    heading: { fontSize: 28, lineHeight: 36, color: C.text, fontFamily: 'Poppins_700Bold' },
    headingAccent: { color: C.accent },
    subtitle: {
        marginTop: 8,
        marginBottom: 22,
        fontSize: 13,
        lineHeight: 20,
        color: '#8A869A',
        fontFamily: 'Poppins_400Regular',
    },

    recommendationCard: {
        backgroundColor: C.card,
        borderRadius: 22,
        padding: 22,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: C.border,
    },
    iconCircle: {
        width: 62,
        height: 62,
        borderRadius: 31,
        backgroundColor: '#E2F5F3',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    cardLabel: { fontSize: 10, letterSpacing: 1.2, color: C.accent, fontFamily: 'Poppins_600SemiBold' },
    recommendationTitle: {
        marginTop: 12,
        fontSize: 22,
        lineHeight: 30,
        textAlign: 'center',
        color: C.text,
        fontFamily: 'Poppins_700Bold',
    },
    explanation: {
        marginTop: 10,
        fontSize: 12,
        lineHeight: 19,
        textAlign: 'center',
        color: C.body,
        fontFamily: 'Poppins_400Regular',
    },
    loadingContainer: { alignItems: 'center', paddingVertical: 22 },
    loadingText: { marginTop: 12, fontSize: 13, color: C.body, fontFamily: 'Poppins_400Regular' },
    errorContainer: { alignItems: 'center', paddingTop: 16 },
    errorTitle: { marginTop: 8, fontSize: 16, color: '#E0574A', fontFamily: 'Poppins_600SemiBold' },
    errorText: {
        marginTop: 6,
        fontSize: 12,
        lineHeight: 19,
        color: '#4C4860',
        textAlign: 'center',
        fontFamily: 'Poppins_400Regular',
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: '#5B47E0',
        paddingHorizontal: 19,
        paddingVertical: 11,
        borderRadius: 11,
        marginTop: 14,
    },
    retryText: { fontSize: 13, color: '#FFFFFF', fontFamily: 'Poppins_600SemiBold' },

    card: {
        marginTop: 16,
        backgroundColor: C.card,
        borderRadius: 18,
        padding: 17,
        borderWidth: 1,
        borderColor: C.border,
    },
    cardTitle: { fontSize: 16, color: C.text, marginBottom: 12, fontFamily: 'Poppins_600SemiBold' },
    evidenceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    evidenceIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: C.raised,
        alignItems: 'center',
        justifyContent: 'center',
    },
    evidenceLabel: { fontSize: 12, color: C.muted, marginBottom: 2, fontFamily: 'Poppins_400Regular' },
    evidenceValue: { fontSize: 15, color: C.text, fontFamily: 'Poppins_600SemiBold' },
    divider: { height: 1, backgroundColor: C.divider, marginVertical: 13 },
    smallNote: { fontSize: 11, lineHeight: 18, color: C.muted, marginTop: 14, fontFamily: 'Poppins_400Regular' },

    noteCard: {
        flexDirection: 'row',
        gap: 10,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 14,
        padding: 14,
        marginTop: 16,
    },
    noteText: { flex: 1, fontSize: 12, lineHeight: 18, color: C.body, fontFamily: 'Poppins_400Regular' },

    ctaWrap: { marginTop: 22, height: 58, borderRadius: 18, overflow: 'hidden' },
    cta: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: 20,
        paddingRight: 7,
    },
    ctaText: { color: '#FFFFFF', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },
    ctaArrow: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
