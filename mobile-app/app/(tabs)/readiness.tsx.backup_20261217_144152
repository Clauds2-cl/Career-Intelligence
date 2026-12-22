import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    StatusBar,
    TextInput,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { AppBackground } from '../../src/ui/kit';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../src/context/OnboardingContext';
import { getStoredToken } from '../services/api';

const backgroundImage = require('../../assets/images/backgrounds/patterns3.jpeg');

const API_BASE_URL = 'http://192.168.57.167:8001';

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
    danger: '#E0574A',
    onAccent: '#FFFFFF',
};

type YesNo = 'Yes' | 'No';

type ReadinessResult = {
    readiness_score: number;
    readiness_status: string;
    score_breakdown: Record<string, number>;
    recommendations: string[];
};

export default function ReadinessScreen() {
    const {
        cvId,
        skillGapAssessment,
        recommendedCareer,
    } = useOnboarding();

    const [certification, setCertification] = useState('');
    const [internship, setInternship] = useState<YesNo>('No');
    const [industrialAttachment, setIndustrialAttachment] = useState<YesNo>('No');
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<ReadinessResult | null>(null);

    const items = [
        {
            title: 'Career direction',
            description: recommendedCareer || 'Complete your career recommendation.',
            complete: Boolean(recommendedCareer),
            icon: 'compass-outline' as const,
            action: () => router.push('/onboarding/recommendation'),
        },
        {
            title: 'CV and professional profile',
            description: cvId
                ? 'Your CV has been uploaded.'
                : 'Upload your CV to review your professional profile.',
            complete: Boolean(cvId),
            icon: 'document-text-outline' as const,
            action: () => router.push('/onboarding/cv-upload'),
        },
        {
            title: 'Career-aligned skills',
            description: skillGapAssessment
                ? 'Your skills assessment is available.'
                : 'Complete a skills assessment for your chosen career.',
            complete: Boolean(skillGapAssessment),
            icon: 'ribbon-outline' as const,
            action: () => router.push('/onboarding/skill-gap'),
        },
    ];

    const completed = items.filter(item => item.complete).length;

    const profileStatus = completed === 3
        ? 'Profile milestones completed'
        : completed === 0
            ? 'Getting started'
            : 'In progress';

    const submitAssessment = async () => {
        if (submitting) return;

        const cleanCertification = certification.trim();

        if (!cleanCertification) {
            Alert.alert(
                'Certification required',
                'Enter the name of a professional certification or type "None" if you do not have one.',
            );
            return;
        }

        const payload = {
            Certification: cleanCertification,
            Internship: internship,
            Industrial_Attachment: industrialAttachment,
        };

        try {
            setSubmitting(true);
            setResult(null);

            const token = await getStoredToken();

            if (!token) {
                throw new Error('Your session has expired. Please log in again.');
            }

            const response = await fetch(
                `${API_BASE_URL}/api/recommendations/readiness/`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify(payload),
                },
            );

            const responseText = await response.text();
            let data: Record<string, any> = {};

            try {
                data = responseText ? JSON.parse(responseText) : {};
            } catch {
                throw new Error('The server returned an unreadable response.');
            }

            if (!response.ok) {
                const missing = Array.isArray(data.missing_fields)
                    ? ` Missing information: ${data.missing_fields.join(', ')}.`
                    : '';

                const message = typeof data.error === 'string'
                    ? data.error + missing
                    : `Assessment failed. Server returned ${response.status}.`;

                throw new Error(message);
            }

            if (
                typeof data.readiness_score !== 'number' ||
                typeof data.readiness_status !== 'string' ||
                !data.score_breakdown ||
                !Array.isArray(data.recommendations)
            ) {
                throw new Error(
                    'The server response is incomplete. The readiness score and recommendations were not returned.',
                );
            }

            setResult({
                readiness_score: data.readiness_score,
                readiness_status: data.readiness_status,
                score_breakdown: data.score_breakdown,
                recommendations: data.recommendations,
            });

            Alert.alert(
                'Assessment completed',
                `Your readiness score is ${data.readiness_score}/100. Classification: ${data.readiness_status}.`,
            );
        } catch (error) {
            Alert.alert(
                'Assessment unsuccessful',
                error instanceof Error
                    ? error.message
                    : 'Unable to submit your assessment. Please try again.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    const renderYesNo = (
        value: YesNo,
        onChange: (next: YesNo) => void,
    ) => (
        <View style={styles.choiceRow}>
            {(['Yes', 'No'] as const).map(option => (
                <Pressable
                    key={option}
                    onPress={() => {
                        onChange(option);
                        setResult(null);
                    }}
                    style={[
                        styles.choiceButton,
                        value === option && styles.choiceButtonActive,
                    ]}
                >
                    <Ionicons
                        name={option === 'Yes' ? 'checkmark-circle-outline' : 'close-circle-outline'}
                        size={19}
                        color={value === option ? COLORS.white : COLORS.muted}
                    />
                    <Text
                        style={[
                            styles.choiceText,
                            value === option && styles.choiceTextActive,
                        ]}
                    >
                        {option}
                    </Text>
                </Pressable>
            ))}
        </View>
    );

    const breakdownLabels: Record<string, string> = {
        CV_Quality: 'CV quality',
        Certification: 'Professional certification',
        Internship: 'Internship experience',
        Industrial_Attachment: 'Industrial attachment',
        Communication: 'Communication',
        Leadership: 'Leadership',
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
                    keyboardShouldPersistTaps="handled"
                >
                    <Pressable
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons name="arrow-back" size={20} color={COLORS.white} />
                        <Text style={styles.backText}>Dashboard</Text>
                    </Pressable>

                    <Text style={styles.eyebrow}>YOUR CAREER JOURNEY</Text>

                    <Text style={styles.title}>
                        Employability readiness
                    </Text>

                    <Text style={styles.subtitle}>
                        Track your career preparation and assess how ready you are to enter the employment market.
                    </Text>

                    {/* PROFILE MILESTONES */}

                    <View style={styles.statusCard}>
                        <View style={styles.statusTop}>
                            <View>
                                <Text style={styles.statusLabel}>
                                    YOUR CURRENT STATUS
                                </Text>

                                <Text style={styles.statusTitle}>
                                    {profileStatus}
                                </Text>
                            </View>

                            <View style={styles.statusIcon}>
                                <Ionicons
                                    name="trending-up-outline"
                                    size={24}
                                    color={COLORS.gold}
                                />
                            </View>
                        </View>

                        <View style={styles.progressTrack}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        width: `${(completed / items.length) * 100}%`,
                                    },
                                ]}
                            />
                        </View>

                        <Text style={styles.progressText}>
                            {completed} of {items.length} profile milestones completed
                        </Text>
                    </View>

                    <Text style={styles.sectionTitle}>
                        Your readiness areas
                    </Text>

                    {items.map(item => (
                        <Pressable
                            key={item.title}
                            style={({ pressed }) => [
                                styles.itemCard,
                                pressed && styles.pressed,
                            ]}
                            onPress={item.action}
                        >
                            <View style={styles.itemIcon}>
                                <Ionicons
                                    name={item.icon}
                                    size={21}
                                    color={COLORS.tealLight}
                                />
                            </View>

                            <View style={styles.itemContent}>
                                <Text style={styles.itemTitle}>
                                    {item.title}
                                </Text>

                                <Text style={styles.itemDescription}>
                                    {item.description}
                                </Text>

                                <Text
                                    style={[
                                        styles.itemStatus,
                                        item.complete && styles.completedText,
                                    ]}
                                >
                                    {item.complete ? 'Completed' : 'Needs attention'}
                                </Text>
                            </View>

                            <Ionicons
                                name={
                                    item.complete
                                        ? 'checkmark-circle'
                                        : 'chevron-forward'
                                }
                                size={21}
                                color={
                                    item.complete
                                        ? COLORS.tealLight
                                        : COLORS.muted
                                }
                            />
                        </Pressable>
                    ))}

                    {/* AUTOMATICALLY ASSESSED AREAS */}

                    <View style={styles.assessmentHeader}>
                        <Text style={styles.eyebrow}>
                            PERSONAL ASSESSMENT
                        </Text>

                        <Text style={styles.sectionTitle}>
                            Assess your employability
                        </Text>

                        <Text style={styles.subtitle}>
                            Your CV quality, communication and leadership are assessed automatically using your saved records. You only provide your professional experience information below.
                        </Text>
                    </View>

                    <View style={styles.questionCard}>
                        <View style={styles.autoHeading}>
                            <Text style={styles.questionNumber}>
                                AUTOMATIC AREA 1
                            </Text>

                            <View style={styles.autoBadge}>
                                <Ionicons
                                    name="sync-circle-outline"
                                    size={14}
                                    color={COLORS.tealLight}
                                />
                                <Text style={styles.autoBadgeText}>
                                    Automatic
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.questionTitle}>CV quality</Text>

                        <Text style={styles.questionDescription}>
                            Retrieved from your latest completed CV analysis. No self-rating required.
                        </Text>

                        <Text style={styles.autoSource}>
                            Source: Your uploaded CV analysis
                        </Text>
                    </View>

                    <View style={styles.questionCard}>
                        <View style={styles.autoHeading}>
                            <Text style={styles.questionNumber}>
                                AUTOMATIC AREA 2
                            </Text>

                            <View style={styles.autoBadge}>
                                <Ionicons
                                    name="sync-circle-outline"
                                    size={14}
                                    color={COLORS.tealLight}
                                />
                                <Text style={styles.autoBadgeText}>
                                    Automatic
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.questionTitle}>Communication</Text>

                        <Text style={styles.questionDescription}>
                            Retrieved from your saved academic profile. No self-rating required.
                        </Text>

                        <Text style={styles.autoSource}>
                            Source: Your academic profile
                        </Text>
                    </View>

                    <View style={styles.questionCard}>
                        <View style={styles.autoHeading}>
                            <Text style={styles.questionNumber}>
                                AUTOMATIC AREA 3
                            </Text>

                            <View style={styles.autoBadge}>
                                <Ionicons
                                    name="sync-circle-outline"
                                    size={14}
                                    color={COLORS.tealLight}
                                />
                                <Text style={styles.autoBadgeText}>
                                    Automatic
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.questionTitle}>Leadership</Text>

                        <Text style={styles.questionDescription}>
                            Retrieved from your saved academic profile. No self-rating required.
                        </Text>

                        <Text style={styles.autoSource}>
                            Source: Your academic profile
                        </Text>
                    </View>

                    {/* STUDENT-PROVIDED INFORMATION */}

                    <View style={styles.questionCard}>
                        <Text style={styles.questionNumber}>AREA 4</Text>

                        <Text style={styles.questionTitle}>
                            Professional certification
                        </Text>

                        <Text style={styles.questionDescription}>
                            Do you hold any professional, technical or industry-recognised certification?
                        </Text>

                        <TextInput
                            style={styles.textInput}
                            placeholder="e.g. CPA, ACCA, Google Data Analytics"
                            placeholderTextColor={COLORS.muted}
                            value={certification}
                            onChangeText={value => {
                                setCertification(value);
                                setResult(null);
                            }}
                            autoCapitalize="words"
                            maxLength={150}
                        />

                        <Text style={styles.helperText}>
                            If you do not have one, enter "None".
                        </Text>
                    </View>

                    <View style={styles.questionCard}>
                        <Text style={styles.questionNumber}>AREA 5</Text>

                        <Text style={styles.questionTitle}>
                            Internship experience
                        </Text>

                        <Text style={styles.questionDescription}>
                            Have you completed or participated in an internship?
                        </Text>

                        {renderYesNo(internship, setInternship)}
                    </View>

                    <View style={styles.questionCard}>
                        <Text style={styles.questionNumber}>AREA 6</Text>

                        <Text style={styles.questionTitle}>
                            Industrial attachment
                        </Text>

                        <Text style={styles.questionDescription}>
                            Have you completed or participated in an industrial attachment?
                        </Text>

                        {renderYesNo(industrialAttachment, setIndustrialAttachment)}
                    </View>

                    <Pressable
                        onPress={submitAssessment}
                        disabled={submitting}
                        style={({ pressed }) => [
                            styles.submitButton,
                            pressed && styles.pressed,
                            submitting && styles.disabledButton,
                        ]}
                    >
                        {submitting ? (
                            <ActivityIndicator color={COLORS.onAccent} />
                        ) : (
                            <>
                                <Text style={styles.submitButtonText}>
                                    Submit readiness assessment
                                </Text>

                                <Ionicons
                                    name="arrow-forward"
                                    size={18}
                                    color={COLORS.onAccent}
                                />
                            </>
                        )}
                    </Pressable>

                    {/* RESULTS ONLY APPEAR AFTER SUCCESSFUL SUBMISSION */}

                    {result && (
                        <View style={styles.resultCard}>
                            <Ionicons
                                name="checkmark-circle"
                                size={32}
                                color={COLORS.tealLight}
                            />

                            <Text style={styles.resultLabel}>
                                YOUR EMPLOYABILITY READINESS SCORE
                            </Text>

                            <Text style={styles.scoreValue}>
                                {result.readiness_score}
                                <Text style={styles.scoreOutOf}>/100</Text>
                            </Text>

                            <Text style={styles.resultValue}>
                                {result.readiness_status}
                            </Text>

                            <Text style={styles.resultDescription}>
                                Your score is calculated from your CV analysis, academic profile and the experience information you submitted.
                            </Text>

                            <View style={styles.breakdownContainer}>
                                <Text style={styles.breakdownTitle}>
                                    Score breakdown
                                </Text>

                                {Object.entries(result.score_breakdown).map(
                                    ([key, value]) => (
                                        <View key={key} style={styles.breakdownRow}>
                                            <Text style={styles.breakdownLabel}>
                                                {breakdownLabels[key] || key.replace(/_/g, ' ')}
                                            </Text>

                                            <Text style={styles.breakdownValue}>
                                                {value} pts
                                            </Text>
                                        </View>
                                    )
                                )}
                            </View>

                            <View style={styles.recommendationsContainer}>
                                <Text style={styles.breakdownTitle}>
                                    Recommended next steps
                                </Text>

                                {result.recommendations.map(
                                    (recommendation, index) => (
                                        <View
                                            key={`${index}-${recommendation}`}
                                            style={styles.recommendationRow}
                                        >
                                            <Ionicons
                                                name="arrow-forward-circle"
                                                size={17}
                                                color={COLORS.tealLight}
                                            />

                                            <Text style={styles.recommendationText}>
                                                {recommendation}
                                            </Text>
                                        </View>
                                    )
                                )}
                            </View>

                            <Pressable
                                onPress={() => router.push('/assessment-history')}
                                style={styles.historyButton}
                            >
                                <Text style={styles.historyButtonText}>
                                    View assessment history
                                </Text>

                                <Ionicons
                                    name="time-outline"
                                    size={17}
                                    color={COLORS.tealLight}
                                />
                            </Pressable>
                        </View>
                    )}

                    <View style={styles.noteCard}>
                        <Ionicons
                            name="information-circle-outline"
                            size={19}
                            color={COLORS.tealLight}
                        />

                        <Text style={styles.noteText}>
                            This assessment uses your saved CV and academic information alongside the experience details you provide. Certification and work experience are self-reported and are not independently verified. The result is a guidance tool, not a guarantee of employment.
                        </Text>
                    </View>

                    <Pressable
                        style={styles.dashboardButton}
                        onPress={() => router.replace('/(tabs)')}
                    >
                        <Text style={styles.dashboardButtonText}>
                            Back to dashboard
                        </Text>

                        <Ionicons
                            name="arrow-forward"
                            size={17}
                            color={COLORS.onAccent}
                        />
                    </Pressable>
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
        paddingBottom: 110,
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
        fontSize: 25,
        fontWeight: '800',
        marginBottom: 9,
    },
    subtitle: {
        color: COLORS.muted,
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 23,
    },
    statusCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 27,
    },
    statusTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 19,
    },
    statusLabel: {
        color: COLORS.muted,
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 7,
    },
    statusTitle: {
        color: COLORS.gold,
        fontSize: 19,
        fontWeight: '800',
    },
    statusIcon: {
        width: 43,
        height: 43,
        borderRadius: 14,
        backgroundColor: COLORS.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressTrack: {
        height: 7,
        backgroundColor: '#ECE9F3',
        borderRadius: 10,
        overflow: 'hidden',
        marginBottom: 10,
    },
    progressFill: {
        height: '100%',
        backgroundColor: COLORS.teal,
        borderRadius: 10,
    },
    progressText: {
        color: COLORS.muted,
        fontSize: 11,
    },
    sectionTitle: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '800',
        marginBottom: 13,
    },
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 15,
        borderRadius: 15,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 11,
    },
    itemIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    itemContent: {
        flex: 1,
    },
    itemTitle: {
        color: COLORS.white,
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 5,
    },
    itemDescription: {
        color: COLORS.muted,
        fontSize: 11,
        lineHeight: 16,
    },
    itemStatus: {
        color: COLORS.gold,
        fontSize: 10,
        fontWeight: '700',
        marginTop: 7,
    },
    completedText: {
        color: COLORS.tealLight,
    },
    assessmentHeader: {
        marginTop: 25,
        marginBottom: 5,
    },
    questionCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 13,
    },
    questionNumber: {
        color: COLORS.gold,
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 1.2,
        marginBottom: 8,
    },
    questionTitle: {
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '800',
        marginBottom: 7,
    },
    questionDescription: {
        color: COLORS.muted,
        fontSize: 11,
        lineHeight: 17,
        marginBottom: 15,
    },
    textInput: {
        backgroundColor: COLORS.surfaceLight,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        paddingHorizontal: 13,
        paddingVertical: 13,
        color: COLORS.white,
        fontSize: 12,
    },
    helperText: {
        color: COLORS.muted,
        fontSize: 10,
        marginTop: 8,
    },
    choiceRow: {
        flexDirection: 'row',
        gap: 12,
    },
    choiceButton: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        padding: 13,
        backgroundColor: COLORS.surfaceLight,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 11,
    },
    choiceButtonActive: {
        backgroundColor: COLORS.teal,
        borderColor: COLORS.tealLight,
    },
    choiceText: {
        color: COLORS.muted,
        fontSize: 13,
        fontWeight: '700',
    },
    choiceTextActive: {
        color: COLORS.onAccent,
    },
    submitButton: {
        backgroundColor: COLORS.teal,
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 10,
        marginBottom: 18,
    },
    submitButtonText: {
        color: COLORS.onAccent,
        fontSize: 13,
        fontWeight: '800',
    },
    disabledButton: {
        opacity: 0.65,
    },
    resultCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.teal,
        padding: 18,
        alignItems: 'center',
        marginBottom: 18,
    },
    resultLabel: {
        color: COLORS.muted,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.2,
        marginTop: 12,
    },
    resultValue: {
        color: COLORS.gold,
        fontSize: 22,
        fontWeight: '800',
        marginTop: 7,
        textAlign: 'center',
    },
    resultDescription: {
        color: COLORS.muted,
        fontSize: 11,
        lineHeight: 17,
        textAlign: 'center',
        marginTop: 9,
    },
    historyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 15,
    },
    historyButtonText: {
        color: COLORS.tealLight,
        fontSize: 12,
        fontWeight: '700',
    },
    noteCard: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderRadius: 13,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: COLORS.border,
        marginTop: 9,
        marginBottom: 20,
    },
    noteText: {
        flex: 1,
        color: COLORS.muted,
        fontSize: 10,
        lineHeight: 16,
    },
    dashboardButton: {
        backgroundColor: COLORS.teal,
        borderRadius: 12,
        padding: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    dashboardButtonText: {
        color: COLORS.onAccent,
        fontSize: 13,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.75,
    },
    autoHeading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    autoBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#E2F5F3',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 20,
    },
    autoBadgeText: {
        color: COLORS.tealLight,
        fontSize: 9,
        fontWeight: '700',
    },
    autoSource: {
        color: COLORS.tealLight,
        fontSize: 10,
        marginTop: 10,
        fontWeight: '600',
    },
    scoreValue: {
        color: COLORS.gold,
        fontSize: 48,
        fontWeight: '900',
        marginTop: 10,
    },
    scoreOutOf: {
        color: COLORS.muted,
        fontSize: 22,
        fontWeight: '700',
    },
    breakdownContainer: {
        width: '100%',
        marginTop: 20,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    breakdownTitle: {
        color: COLORS.white,
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 12,
    },
    breakdownRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    breakdownLabel: {
        color: COLORS.muted,
        fontSize: 11,
        flex: 1,
    },
    breakdownValue: {
        color: COLORS.tealLight,
        fontSize: 11,
        fontWeight: '800',
    },
    recommendationsContainer: {
        width: '100%',
        marginTop: 18,
    },
    recommendationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 10,
    },
    recommendationText: {
        color: COLORS.muted,
        fontSize: 11,
        lineHeight: 17,
        flex: 1,
    },
});