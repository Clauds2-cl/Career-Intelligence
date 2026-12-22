
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    FlatList,
} from 'react-native';
import { AppBackground } from '../../src/ui/kit';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import skillGapDataset from '../../data/skillGapDataset.json';
import { useOnboarding } from '../../src/context/OnboardingContext';
import { API_BASE_URL, getStoredToken } from '../services/api';

const backgroundImage = require('../../assets/images/backgrounds/patterns3.jpeg');

const COLORS = {
    background: '#F5F3FA',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    cardLight: '#F7F6FB',
    teal: '#5B47E0',
    tealLight: '#22A9A2',
    paleTeal: '#22A9A2',
    gold: '#D08E00',
    white: '#1E1B2E',
    muted: '#8A869A',
    border: '#ECE9F3',
    warning: '#B46514',
    warningBackground: '#FDEEDC',
    successBackground: '#E2F6EF',
    error: '#E0574A',
    onAccent: '#FFFFFF',
};

type SkillGapRecord = {
    Desired_Career: string;
    Current_Skill: string;
    Missing_Skill: string;
    Recommended_Certification: string;
    observed_skill_gap_levels: string[];
};

type EvidenceItem = {
    section: string;
    excerpt: string;
};

type DevelopmentRecommendation = {
    skill_to_develop: string;
    related_demonstrated_skill: string;
    recommended_certification: string;
};

type AssessmentSummary = {
    career_skills_identified: number;
    demonstrated_skills: number;
    skills_not_evidenced: number;
    development_recommendations: number;
};

type AssessmentResult = {
    success: boolean;
    assessment_type: string;
    matching_method: string;
    desired_career: string;
    cv_id: string;
    summary: AssessmentSummary;
    demonstrated_skills: string[];
    not_evidenced_skills: string[];
    evidence_by_skill: Record<string, EvidenceItem[]>;
    development_recommendations: DevelopmentRecommendation[];
    interpretation_note: string;
};

type PickerType = 'career' | null;

type SkillStatus = {
    name: string;
    demonstrated: boolean;
    evidence: EvidenceItem[];
};

const dataset = skillGapDataset as SkillGapRecord[];

function unique(values: string[]) {
    return [...new Set(values.filter(Boolean))].sort((a, b) =>
        a.localeCompare(b)
    );
}

function cleanFilename(value: string) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

function formatDateLabel(index: number) {
    return `STEP ${String(index + 1).padStart(2, '0')}`;
}

export default function SkillGapScreen() {
    const router = useRouter();

    const {
        journey,
        cvId,
        cvFilename,
        recommendedCareer,
        skillGapAssessment,
        setSkillGapAssessment,
    } = useOnboarding();

    const [career, setCareer] = useState(recommendedCareer || '');
    const [picker, setPicker] = useState<PickerType>(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [assessment, setAssessment] =
        useState<AssessmentResult | null>(() => {
            if (
                skillGapAssessment &&
                skillGapAssessment.success === true &&
                typeof skillGapAssessment.desired_career === 'string' &&
                typeof skillGapAssessment.summary === 'object' &&
                Array.isArray(skillGapAssessment.demonstrated_skills) &&
                Array.isArray(skillGapAssessment.not_evidenced_skills)
            ) {
                return skillGapAssessment as unknown as AssessmentResult;
            }

            return null;
        });

    const [error, setError] = useState('');
    const [expandedSkills, setExpandedSkills] = useState<string[]>([]);
    const [showAllRecommendations, setShowAllRecommendations] = useState(false);

    const isEligible =
        journey === 'university' || journey === 'graduate';

    const careers = useMemo(
        () => unique(dataset.map(item => item.Desired_Career)),
        []
    );

    useEffect(() => {
        if (
            recommendedCareer &&
            careers.some(
                item => item.toLowerCase() === recommendedCareer.toLowerCase()
            )
        ) {
            setCareer(recommendedCareer);
        }
    }, [recommendedCareer, careers]);

    const pickerOptions = useMemo(() => {
        const query = search.trim().toLowerCase();

        return careers.filter(item =>
            item.toLowerCase().includes(query)
        );
    }, [careers, search]);

    const openPicker = () => {
        setSearch('');
        setPicker('career');
    };

    const closePicker = () => {
        setPicker(null);
        setSearch('');
    };

    const selectCareer = (value: string) => {
        setCareer(value);
        setAssessment(null);
        setSkillGapAssessment(null);
        setExpandedSkills([]);
        setShowAllRecommendations(false);
        setError('');
        closePicker();
    };

    const analyzeSkillGap = async () => {
        if (!cvId) {
            setError(
                'No uploaded CV was found. Please return to the CV upload step and upload your CV again.'
            );
            return;
        }

        if (!career) {
            setError('Please select your desired career.');
            return;
        }

        setLoading(true);
        setError('');
        setAssessment(null);
        setExpandedSkills([]);
        setShowAllRecommendations(false);

        try {
            const token = await getStoredToken();

            if (!token) {
                throw new Error(
                    'Your session has expired. Please log in again.'
                );
            }

            const response = await fetch(
                `${API_BASE_URL}/api/cv/skills-assessment/`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Token ${token}`,
                    },
                    body: JSON.stringify({
                        cv_id: cvId,
                        desired_career: career,
                    }),
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    data.detail ||
                    'Unable to complete your CV skills assessment.'
                );
            }

            if (
                !data.success ||
                !data.summary ||
                !Array.isArray(data.demonstrated_skills) ||
                !Array.isArray(data.not_evidenced_skills)
            ) {
                throw new Error(
                    'The server returned an incomplete assessment. Please try again.'
                );
            }

            const completedAssessment = data as AssessmentResult;

            setAssessment(completedAssessment);

            setSkillGapAssessment(
                completedAssessment as unknown as Record<string, unknown>
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to connect to the server. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const resetAnalysis = () => {
        setAssessment(null);
        setSkillGapAssessment(null);
        setExpandedSkills([]);
        setShowAllRecommendations(false);
        setError('');
    };

    const startNewCareerAssessment = () => {
        setCareer('');
        setAssessment(null);
        setSkillGapAssessment(null);
        setExpandedSkills([]);
        setShowAllRecommendations(false);
        setError('');
    };

    const toggleSkillEvidence = (skill: string) => {
        setExpandedSkills(previous =>
            previous.includes(skill)
                ? previous.filter(item => item !== skill)
                : [...previous, skill]
        );
    };

    const skillResults = useMemo<SkillStatus[]>(() => {
        if (!assessment) {
            return [];
        }

        const demonstrated = assessment.demonstrated_skills || [];
        const notEvidenced = assessment.not_evidenced_skills || [];

        const allSkills = unique([
            ...demonstrated,
            ...notEvidenced,
        ]);

        return allSkills.map(name => ({
            name,
            demonstrated: demonstrated.some(
                item => item.toLowerCase() === name.toLowerCase()
            ),
            evidence: assessment.evidence_by_skill?.[name] || [],
        }));
    }, [assessment]);

    const recommendationsBySkill = useMemo(() => {
        if (!assessment) {
            return [];
        }

        const grouped = new Map<
            string,
            {
                skill: string;
                certifications: string[];
                relatedSkills: string[];
            }
        >();

        assessment.development_recommendations?.forEach(item => {
            const existing = grouped.get(item.skill_to_develop) || {
                skill: item.skill_to_develop,
                certifications: [],
                relatedSkills: [],
            };

            if (item.recommended_certification) {
                existing.certifications.push(
                    item.recommended_certification
                );
            }

            if (item.related_demonstrated_skill) {
                existing.relatedSkills.push(
                    item.related_demonstrated_skill
                );
            }

            grouped.set(item.skill_to_develop, existing);
        });

        return Array.from(grouped.values()).map(item => ({
            ...item,
            certifications: unique(item.certifications),
            relatedSkills: unique(item.relatedSkills),
        }));
    }, [assessment]);

    const visibleRecommendations = showAllRecommendations
        ? recommendationsBySkill
        : recommendationsBySkill.slice(0, 3);

    if (!isEligible) {
        return (
            <AppBackground
                source={backgroundImage}
                style={styles.background}
                resizeMode="cover"
            >
                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.overlay} />

                    <View style={styles.unavailableContainer}>
                        <Ionicons
                            name="school-outline"
                            size={38}
                            color={COLORS.paleTeal}
                        />

                        <Text style={styles.unavailableTitle}>
                            CV Skills Assessment
                        </Text>

                        <Text style={styles.unavailableSubtitle}>
                            This assessment is designed for university
                            students and graduates.
                        </Text>

                        <Pressable
                            style={styles.backButton}
                            onPress={() => router.back()}
                        >
                            <Text style={styles.buttonText}>
                                Go Back
                            </Text>
                        </Pressable>
                    </View>
                </SafeAreaView>
            </AppBackground>
        );
    }

    return (
        <AppBackground
            source={backgroundImage}
            style={styles.background}
            resizeMode="cover"
        >
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.overlay} />

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.topBar}>
                        <Pressable
                            onPress={() => router.back()}
                            style={styles.backIcon}
                        >
                            <Ionicons
                                name="arrow-back"
                                size={19}
                                color={COLORS.white}
                            />
                        </Pressable>

                        <Text style={styles.stepLabel}>
                            CAREER DEVELOPMENT
                        </Text>
                    </View>

                    <View style={styles.headingContainer}>
                        <View style={styles.iconCircle}>
                            <Ionicons
                                name="trending-up-outline"
                                size={23}
                                color={COLORS.onAccent}
                            />
                        </View>

                        <Text style={styles.heading}>
                            Understand your skill gaps.
                        </Text>

                        <Text style={styles.headingDescription}>
                            Discover which skills your CV demonstrates,
                            which ones are not yet evidenced, and what
                            you can do to strengthen your career profile.
                        </Text>
                    </View>

                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <View style={styles.sectionNumber}>
                                <Text style={styles.sectionNumberText}>
                                    01
                                </Text>
                            </View>

                            <View style={styles.cardHeaderText}>
                                <Text style={styles.cardTitle}>
                                    Your uploaded CV
                                </Text>

                                <Text style={styles.cardDescription}>
                                    Your assessment is based on your uploaded
                                    document.
                                </Text>
                            </View>

                            <Ionicons
                                name="checkmark-circle"
                                size={22}
                                color={COLORS.tealLight}
                            />
                        </View>

                        <View style={styles.cvFileContainer}>
                            <View style={styles.cvFileIcon}>
                                <Ionicons
                                    name="document-text-outline"
                                    size={23}
                                    color={COLORS.tealLight}
                                />
                            </View>

                            <View style={styles.cvFileText}>
                                <Text style={styles.cvFileName}>
                                    {cvFilename
                                        ? cleanFilename(cvFilename)
                                        : 'Uploaded CV'}
                                </Text>

                                <Text style={styles.cvFileStatus}>
                                    CV available for assessment
                                </Text>
                            </View>
                        </View>

                        {!cvId && (
                            <Text style={styles.cvWarning}>
                                No CV record is available. Return to the
                                upload step before continuing.
                            </Text>
                        )}
                    </View>

                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <View style={styles.sectionNumber}>
                                <Text style={styles.sectionNumberText}>
                                    02
                                </Text>
                            </View>

                            <View style={styles.cardHeaderText}>
                                <Text style={styles.cardTitle}>
                                    Career direction
                                </Text>

                                <Text style={styles.cardDescription}>
                                    Which career are you working towards?
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.fieldLabel}>
                            DESIRED CAREER
                        </Text>

                        <Pressable
                            style={styles.selectButton}
                            onPress={openPicker}
                        >
                            <Text
                                style={[
                                    styles.selectText,
                                    !career && styles.placeholder,
                                ]}
                            >
                                {career || 'Select your desired career'}
                            </Text>

                            <Ionicons
                                name="chevron-down"
                                size={18}
                                color={COLORS.muted}
                            />
                        </Pressable>

                        <Text style={styles.sourceNote}>
                            Choose from {careers.length} career options
                            available in the career skills dataset.
                        </Text>
                    </View>

                    {error !== '' && (
                        <View style={styles.errorBox}>
                            <Ionicons
                                name="alert-circle-outline"
                                size={19}
                                color={COLORS.error}
                            />

                            <Text style={styles.errorText}>
                                {error}
                            </Text>
                        </View>
                    )}

                    <Pressable
                        style={[
                            styles.analyzeButton,
                            (!career || !cvId || loading) &&
                                styles.buttonDisabled,
                        ]}
                        disabled={!career || !cvId || loading}
                        onPress={analyzeSkillGap}
                    >
                        {loading ? (
                            <>
                                <ActivityIndicator color={COLORS.onAccent} />

                                <Text style={styles.buttonText}>
                                    Analysing your CV...
                                </Text>
                            </>
                        ) : (
                            <>
                                <Ionicons
                                    name="analytics-outline"
                                    size={18}
                                    color={COLORS.onAccent}
                                />

                                <Text style={styles.buttonText}>
                                    Analyse My CV Skills
                                </Text>

                                <Ionicons
                                    name="arrow-forward"
                                    size={17}
                                    color={COLORS.onAccent}
                                />
                            </>
                        )}
                    </Pressable>

                    {assessment && (
                        <View style={styles.resultsContainer}>
                            <View style={styles.resultsHeading}>
                                <Ionicons
                                    name="checkmark-circle"
                                    size={23}
                                    color={COLORS.tealLight}
                                />

                                <Text style={styles.resultsTitle}>
                                    Assessment completed
                                </Text>
                            </View>

                            <Text style={styles.resultsSubtitle}>
                                Skills assessment for {assessment.desired_career}
                            </Text>

                            <Text style={styles.summaryIntro}>
                                Here is how your CV compares with the skills
                                associated with your selected career.
                            </Text>

                            <View style={styles.summaryGrid}>
                                <View style={styles.summaryCard}>
                                    <Text style={styles.summaryNumber}>
                                        {assessment.summary.career_skills_identified}
                                    </Text>

                                    <Text style={styles.summaryLabel}>
                                        Skills required for target career
                                    </Text>
                                </View>

                                <View style={styles.summaryCard}>
                                    <Text
                                        style={[
                                            styles.summaryNumber,
                                            { color: COLORS.tealLight },
                                        ]}
                                    >
                                        {assessment.summary.demonstrated_skills}
                                    </Text>

                                    <Text style={styles.summaryLabel}>
                                        Skills evidenced in CV
                                    </Text>
                                </View>

                                <View style={styles.summaryCard}>
                                    <Text
                                        style={[
                                            styles.summaryNumber,
                                            { color: COLORS.gold },
                                        ]}
                                    >
                                        {assessment.summary.skills_not_evidenced}
                                    </Text>

                                    <Text style={styles.summaryLabel}>
                                        Skills not evidenced in CV
                                    </Text>
                                </View>

                                <View style={styles.summaryCard}>
                                    <Text
                                        style={[
                                            styles.summaryNumber,
                                            { color: COLORS.tealLight },
                                        ]}
                                    >
                                        {assessment.summary.development_recommendations}
                                    </Text>

                                    <Text style={styles.summaryLabel}>
                                        Suggested development actions
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.legendContainer}>
                                <View style={styles.legendItem}>
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={15}
                                        color={COLORS.tealLight}
                                    />

                                    <Text style={styles.legendText}>
                                        Evidence found
                                    </Text>
                                </View>

                                <View style={styles.legendItem}>
                                    <Ionicons
                                        name="alert-circle"
                                        size={15}
                                        color={COLORS.gold}
                                    />

                                    <Text style={styles.legendText}>
                                        Evidence not found
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.resultSection}>
                                <View style={styles.resultSectionHeader}>
                                    <Ionicons
                                        name="list-outline"
                                        size={20}
                                        color={COLORS.paleTeal}
                                    />

                                    <Text style={styles.resultSectionTitle}>
                                        Your individual skill breakdown
                                    </Text>
                                </View>

                                <Text style={styles.sectionDescription}>
                                    Each skill is classified separately.
                                    Select a skill to inspect its supporting
                                    CV evidence, where available.
                                </Text>

                                {skillResults.length > 0 ? (
                                    skillResults.map((item, index) => {
                                        const expanded =
                                            expandedSkills.includes(item.name);

                                        return (
                                            <View
                                                key={`${item.name}-${index}`}
                                                style={styles.skillDetailCard}
                                            >
                                                <Pressable
                                                    onPress={() =>
                                                        toggleSkillEvidence(item.name)
                                                    }
                                                    style={styles.skillDetailHeader}
                                                >
                                                    <View style={styles.skillDetailLeft}>
                                                        <Ionicons
                                                            name={
                                                                item.demonstrated
                                                                    ? 'checkmark-circle'
                                                                    : 'alert-circle'
                                                            }
                                                            size={20}
                                                            color={
                                                                item.demonstrated
                                                                    ? COLORS.tealLight
                                                                    : COLORS.gold
                                                            }
                                                        />

                                                        <View style={styles.skillDetailText}>
                                                            <Text style={styles.skillName}>
                                                                {item.name}
                                                            </Text>

                                                            <Text
                                                                style={[
                                                                    styles.skillStatus,
                                                                    {
                                                                        color: item.demonstrated
                                                                            ? COLORS.tealLight
                                                                            : COLORS.gold,
                                                                    },
                                                                ]}
                                                            >
                                                                {item.demonstrated
                                                                    ? 'Evidenced in CV'
                                                                    : 'Not evidenced in CV'}
                                                            </Text>
                                                        </View>
                                                    </View>

                                                    <Ionicons
                                                        name={
                                                            expanded
                                                                ? 'chevron-up'
                                                                : 'chevron-down'
                                                        }
                                                        size={18}
                                                        color={COLORS.muted}
                                                    />
                                                </Pressable>

                                                {expanded && (
                                                    <View style={styles.evidenceExpansion}>
                                                        {item.demonstrated &&
                                                        item.evidence.length > 0 ? (
                                                            <>
                                                                <Text style={styles.evidenceExplanation}>
                                                                    Supporting evidence identified:
                                                                </Text>

                                                                {item.evidence.map(
                                                                    (evidence, evidenceIndex) => (
                                                                        <View
                                                                            key={`${item.name}-${evidenceIndex}`}
                                                                            style={styles.evidenceItem}
                                                                        >
                                                                            <Text style={styles.evidenceSection}>
                                                                                {evidence.section}
                                                                            </Text>

                                                                            <Text style={styles.evidenceExcerpt}>
                                                                                "{evidence.excerpt}"
                                                                            </Text>
                                                                        </View>
                                                                    )
                                                                )}
                                                            </>
                                                        ) : (
                                                            <Text style={styles.evidenceExplanation}>
                                                                The assessment did not identify
                                                                sufficient textual evidence for this
                                                                skill in your submitted CV. If you
                                                                possess this skill, consider adding
                                                                relevant projects, experience,
                                                                training or examples to your CV.
                                                            </Text>
                                                        )}
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })
                                ) : (
                                    <Text style={styles.emptyResult}>
                                        No individual skill classifications
                                        were returned.
                                    </Text>
                                )}
                            </View>

                            <View style={styles.resultSection}>
                                <View style={styles.resultSectionHeader}>
                                    <Ionicons
                                        name="rocket-outline"
                                        size={20}
                                        color={COLORS.gold}
                                    />

                                    <Text style={styles.resultSectionTitle}>
                                        Your development roadmap
                                    </Text>
                                </View>

                                <Text style={styles.sectionDescription}>
                                    These are the development actions suggested
                                    by the assessment for your selected career.
                                </Text>

                                {recommendationsBySkill.length > 0 ? (
                                    <>
                                        {visibleRecommendations.map(
                                            (item, index) => (
                                                <View
                                                    key={`${item.skill}-${index}`}
                                                    style={styles.roadmapCard}
                                                >
                                                    <View style={styles.roadmapHeader}>
                                                        <View style={styles.recommendationNumber}>
                                                            <Text style={styles.recommendationNumberText}>
                                                                {index + 1}
                                                            </Text>
                                                        </View>

                                                        <View style={styles.roadmapTitleContainer}>
                                                            <Text style={styles.roadmapStep}>
                                                                {formatDateLabel(index)}
                                                            </Text>

                                                            <Text style={styles.recommendationSkill}>
                                                                Develop {item.skill}
                                                            </Text>
                                                        </View>
                                                    </View>

                                                    {item.relatedSkills.length > 0 && (
                                                        <View style={styles.roadmapDetail}>
                                                            <Ionicons
                                                                name="link-outline"
                                                                size={15}
                                                                color={COLORS.tealLight}
                                                            />

                                                            <Text style={styles.recommendationRelated}>
                                                                Related demonstrated skills: {item.relatedSkills.join(', ')}
                                                            </Text>
                                                        </View>
                                                    )}

                                                    {item.certifications.length > 0 && (
                                                        <View style={styles.certificationBox}>
                                                            <Text style={styles.certificationLabel}>
                                                                SUGGESTED CERTIFICATIONS
                                                            </Text>

                                                            {item.certifications.map(
                                                                (certification, certIndex) => (
                                                                    <Text
                                                                        key={`${certification}-${certIndex}`}
                                                                        style={styles.recommendationCertification}
                                                                    >
                                                                        • {certification}
                                                                    </Text>
                                                                )
                                                            )}
                                                        </View>
                                                    )}
                                                </View>
                                            )
                                        )}

                                        {recommendationsBySkill.length > 3 && (
                                            <Pressable
                                                style={styles.showMoreButton}
                                                onPress={() =>
                                                    setShowAllRecommendations(
                                                        previous => !previous
                                                    )
                                                }
                                            >
                                                <Text style={styles.showMoreText}>
                                                    {showAllRecommendations
                                                        ? 'Show fewer recommendations'
                                                        : `View all ${recommendationsBySkill.length} development areas`}
                                                </Text>

                                                <Ionicons
                                                    name={
                                                        showAllRecommendations
                                                            ? 'chevron-up'
                                                            : 'chevron-down'
                                                    }
                                                    size={16}
                                                    color={COLORS.paleTeal}
                                                />
                                            </Pressable>
                                        )}
                                    </>
                                ) : (
                                    <Text style={styles.emptyResult}>
                                        No specific development recommendations
                                        were returned for this assessment.
                                    </Text>
                                )}
                            </View>

                            <View style={styles.interpretationBox}>
                                <Ionicons
                                    name="information-circle-outline"
                                    size={20}
                                    color={COLORS.paleTeal}
                                />

                                <View style={styles.interpretationContent}>
                                    <Text style={styles.interpretationTitle}>
                                        Understanding your results
                                    </Text>

                                    <Text style={styles.methodNoteText}>
                                        {assessment.interpretation_note ||
                                            'A skill not evidenced in your CV is not necessarily a skill you lack. The assessment identifies evidence found in the submitted document.'}
                                    </Text>

                                    <Text style={styles.methodNoteText}>
                                        This assessment uses keyword-based
                                        evidence matching. It does not
                                        independently test or certify your
                                        actual proficiency.
                                    </Text>
                                </View>
                            </View>

                            <Pressable
                                style={styles.retryButton}
                                onPress={resetAnalysis}
                            >
                                <Ionicons
                                    name="refresh-outline"
                                    size={17}
                                    color={COLORS.paleTeal}
                                />

                                <Text style={styles.retryButtonText}>
                                    Re-run assessment
                                </Text>
                            </Pressable>

                            <Pressable
                                style={styles.newCareerButton}
                                onPress={startNewCareerAssessment}
                            >
                                <Text style={styles.newCareerButtonText}>
                                    Assess another career
                                </Text>
                            </Pressable>

                            <Pressable
                                style={styles.dashboardButton}
                                onPress={() => router.replace('/(tabs)')}
                            >
                                <Text style={styles.dashboardButtonText}>
                                    Continue to dashboard
                                </Text>

                                <Ionicons
                                    name="arrow-forward"
                                    size={17}
                                    color={COLORS.onAccent}
                                />
                            </Pressable>
                        </View>
                    )}

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            Career Intelligence & Employability Readiness
                        </Text>
                    </View>
                </ScrollView>

                <Modal
                    visible={picker === 'career'}
                    transparent
                    animationType="slide"
                    onRequestClose={closePicker}
                >
                    <View style={styles.modalBackdrop}>
                        <Pressable
                            style={styles.modalDismissArea}
                            onPress={closePicker}
                        />

                        <View style={styles.modalContainer}>
                            <View style={styles.modalHandle} />

                            <View style={styles.modalHeader}>
                                <View>
                                    <Text style={styles.modalTitle}>
                                        Select a career
                                    </Text>

                                    <Text style={styles.modalSubtitle}>
                                        Choose the career you want to assess.
                                    </Text>
                                </View>

                                <Pressable
                                    onPress={closePicker}
                                    style={styles.modalClose}
                                >
                                    <Ionicons
                                        name="close"
                                        size={21}
                                        color={COLORS.muted}
                                    />
                                </Pressable>
                            </View>

                            <View style={styles.searchContainer}>
                                <Ionicons
                                    name="search-outline"
                                    size={19}
                                    color={COLORS.muted}
                                />

                                <TextInput
                                    value={search}
                                    onChangeText={setSearch}
                                    placeholder="Search careers..."
                                    placeholderTextColor="#8A869A"
                                    style={styles.searchInput}
                                    autoCapitalize="none"
                                />
                            </View>

                            <FlatList
                                data={pickerOptions}
                                keyExtractor={item => item}
                                keyboardShouldPersistTaps="handled"
                                showsVerticalScrollIndicator={false}
                                ListEmptyComponent={
                                    <Text style={styles.emptyPicker}>
                                        No matching careers found.
                                    </Text>
                                }
                                renderItem={({ item }) => (
                                    <Pressable
                                        style={styles.pickerItem}
                                        onPress={() => selectCareer(item)}
                                    >
                                        <Text style={styles.pickerItemText}>
                                            {item}
                                        </Text>

                                        {career === item && (
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={20}
                                                color={COLORS.tealLight}
                                            />
                                        )}
                                    </Pressable>
                                )}
                            />
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </AppBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
        backgroundColor: COLORS.background,
    },

    safeArea: {
        flex: 1,
    },

    overlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'transparent',
    },

    scrollContent: {
        paddingHorizontal: 18,
        paddingTop: 12,
        paddingBottom: 40,
    },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 22,
    },

    backIcon: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: COLORS.cardLight,
        borderWidth: 1,
        borderColor: COLORS.border,
        justifyContent: 'center',
        alignItems: 'center',
    },

    stepLabel: {
        color: COLORS.paleTeal,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 1.4,
    },

    headingContainer: {
        marginBottom: 23,
    },

    iconCircle: {
        width: 45,
        height: 45,
        borderRadius: 14,
        backgroundColor: COLORS.teal,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
    },

    heading: {
        color: COLORS.white,
        fontSize: 27,
        lineHeight: 36,
        fontFamily: 'Poppins_600SemiBold',
    },

    headingDescription: {
        color: COLORS.muted,
        fontSize: 12,
        lineHeight: 20,
        fontFamily: 'Poppins_400Regular',
        marginTop: 8,
        maxWidth: 340,
    },

    card: {
        backgroundColor: COLORS.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        marginBottom: 14,
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },

    sectionNumber: {
        width: 35,
        height: 35,
        borderRadius: 11,
        backgroundColor: COLORS.teal,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 11,
    },

    sectionNumberText: {
        color: COLORS.white,
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },

    cardHeaderText: {
        flex: 1,
    },

    cardTitle: {
        color: COLORS.white,
        fontSize: 13,
        fontFamily: 'Poppins_600SemiBold',
    },

    cardDescription: {
        color: COLORS.muted,
        fontSize: 9,
        fontFamily: 'Poppins_400Regular',
        marginTop: 3,
    },

    cvFileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: 12,
    },

    cvFileIcon: {
        width: 40,
        height: 40,
        borderRadius: 11,
        backgroundColor: COLORS.cardLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 11,
    },

    cvFileText: {
        flex: 1,
    },

    cvFileName: {
        color: COLORS.white,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
    },

    cvFileStatus: {
        color: COLORS.tealLight,
        fontSize: 9,
        fontFamily: 'Poppins_500Medium',
        marginTop: 4,
    },

    cvWarning: {
        color: COLORS.error,
        fontSize: 10,
        lineHeight: 16,
        fontFamily: 'Poppins_500Medium',
        marginTop: 10,
    },

    fieldLabel: {
        color: COLORS.muted,
        fontSize: 9,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 0.7,
        marginBottom: 8,
    },

    selectButton: {
        minHeight: 49,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: COLORS.surface,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 13,
    },

    selectText: {
        flex: 1,
        color: COLORS.white,
        fontSize: 11,
        fontFamily: 'Poppins_500Medium',
        marginRight: 8,
    },

    placeholder: {
        color: '#8A869A',
        fontFamily: 'Poppins_400Regular',
    },

    sourceNote: {
        color: COLORS.muted,
        fontSize: 9,
        fontFamily: 'Poppins_400Regular',
        marginTop: 9,
        lineHeight: 14,
    },

    errorBox: {
        backgroundColor: '#FDE5E3',
        borderColor: '#F3C3BE',
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        marginBottom: 12,
    },

    errorText: {
        flex: 1,
        color: '#B8382C',
        fontSize: 10,
        fontFamily: 'Poppins_500Medium',
        lineHeight: 16,
    },

    analyzeButton: {
        minHeight: 52,
        borderRadius: 13,
        backgroundColor: COLORS.teal,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 10,
        marginTop: 3,
        marginBottom: 16,
        paddingHorizontal: 15,
    },

    buttonDisabled: {
        opacity: 0.48,
    },

    buttonText: {
        color: COLORS.onAccent,
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },

    resultsContainer: {
        backgroundColor: COLORS.card,
        borderRadius: 18,
        padding: 16,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    resultsHeading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 5,
    },

    resultsTitle: {
        color: COLORS.white,
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
    },

    resultsSubtitle: {
        color: COLORS.paleTeal,
        fontSize: 10,
        lineHeight: 16,
        fontFamily: 'Poppins_500Medium',
        marginBottom: 7,
    },

    summaryIntro: {
        color: COLORS.muted,
        fontSize: 10,
        lineHeight: 17,
        fontFamily: 'Poppins_400Regular',
        marginBottom: 14,
    },

    summaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 9,
        marginBottom: 14,
    },

    summaryCard: {
        width: '48%',
        flexGrow: 1,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 13,
        padding: 12,
        minHeight: 91,
        justifyContent: 'center',
    },

    summaryNumber: {
        color: COLORS.paleTeal,
        fontSize: 25,
        fontFamily: 'Poppins_600SemiBold',
    },

    summaryLabel: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 15,
        fontFamily: 'Poppins_500Medium',
        marginTop: 4,
    },

    legendContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 14,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: COLORS.border,
    },

    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    legendText: {
        color: COLORS.muted,
        fontSize: 9,
        fontFamily: 'Poppins_400Regular',
    },

    resultSection: {
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        paddingTop: 16,
        marginTop: 5,
        marginBottom: 10,
    },

    resultSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
    },

    resultSectionTitle: {
        color: COLORS.white,
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
        flex: 1,
    },

    sectionDescription: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
        marginTop: 6,
        marginBottom: 12,
    },

    skillDetailCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 9,
        overflow: 'hidden',
    },

    skillDetailHeader: {
        minHeight: 62,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 10,
    },

    skillDetailLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },

    skillDetailText: {
        flex: 1,
    },

    skillName: {
        color: COLORS.white,
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },

    skillStatus: {
        fontSize: 9,
        fontFamily: 'Poppins_500Medium',
        marginTop: 4,
    },

    evidenceExpansion: {
        paddingHorizontal: 13,
        paddingBottom: 13,
        paddingTop: 11,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },

    evidenceExplanation: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
    },

    evidenceItem: {
        borderLeftWidth: 2,
        borderLeftColor: COLORS.teal,
        paddingLeft: 10,
        marginTop: 9,
    },

    evidenceSection: {
        color: COLORS.paleTeal,
        fontSize: 9,
        fontFamily: 'Poppins_600SemiBold',
        marginBottom: 4,
    },

    evidenceExcerpt: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
    },

    emptyResult: {
        color: COLORS.muted,
        fontSize: 10,
        lineHeight: 17,
        fontFamily: 'Poppins_400Regular',
        paddingVertical: 8,
    },

    roadmapCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 13,
        padding: 13,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    roadmapHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 9,
    },

    recommendationNumber: {
        width: 30,
        height: 30,
        borderRadius: 9,
        backgroundColor: '#E2F5F3',
        justifyContent: 'center',
        alignItems: 'center',
    },

    recommendationNumberText: {
        color: COLORS.paleTeal,
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },

    roadmapTitleContainer: {
        flex: 1,
    },

    roadmapStep: {
        color: COLORS.gold,
        fontSize: 8,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 1,
        marginBottom: 3,
    },

    recommendationSkill: {
        color: COLORS.white,
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },

    roadmapDetail: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 7,
        marginTop: 4,
    },

    recommendationRelated: {
        color: COLORS.tealLight,
        fontSize: 9,
        lineHeight: 15,
        fontFamily: 'Poppins_400Regular',
        flex: 1,
    },

    certificationBox: {
        backgroundColor: COLORS.cardLight,
        borderRadius: 9,
        padding: 10,
        marginTop: 10,
    },

    certificationLabel: {
        color: COLORS.gold,
        fontSize: 8,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 0.6,
        marginBottom: 6,
    },

    recommendationCertification: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
        marginTop: 2,
    },

    showMoreButton: {
        minHeight: 42,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 10,
        marginTop: 3,
    },

    showMoreText: {
        color: COLORS.paleTeal,
        fontSize: 9,
        fontFamily: 'Poppins_600SemiBold',
    },

    interpretationBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 9,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 12,
        padding: 12,
        marginTop: 10,
    },

    interpretationContent: {
        flex: 1,
        gap: 7,
    },

    interpretationTitle: {
        color: COLORS.white,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
    },

    methodNoteText: {
        color: COLORS.muted,
        fontSize: 9,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
    },

    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        minHeight: 44,
        marginTop: 13,
    },

    retryButtonText: {
        color: COLORS.paleTeal,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
    },

    newCareerButton: {
        borderWidth: 1,
        borderColor: COLORS.teal,
        borderRadius: 12,
        minHeight: 45,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 5,
    },

    newCareerButtonText: {
        color: COLORS.paleTeal,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
    },

    dashboardButton: {
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: COLORS.teal,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        marginTop: 10,
        paddingHorizontal: 15,
    },

    dashboardButtonText: {
        color: COLORS.onAccent,
        fontSize: 10,
        fontFamily: 'Poppins_600SemiBold',
    },

    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 17,
    },

    footerText: {
        color: COLORS.muted,
        fontSize: 8,
        fontFamily: 'Poppins_400Regular',
        textAlign: 'center',
    },

    unavailableContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 28,
    },

    unavailableTitle: {
        color: COLORS.white,
        fontSize: 23,
        fontFamily: 'Poppins_600SemiBold',
        marginTop: 15,
    },

    unavailableSubtitle: {
        color: COLORS.muted,
        fontSize: 11,
        fontFamily: 'Poppins_400Regular',
        textAlign: 'center',
        lineHeight: 19,
        marginTop: 9,
        marginBottom: 20,
    },

    backButton: {
        backgroundColor: COLORS.teal,
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 25,
    },

    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'flex-end',
    },

    modalDismissArea: {
        flex: 1,
    },

    modalContainer: {
        height: '75%',
        backgroundColor: COLORS.background,
        borderTopLeftRadius: 23,
        borderTopRightRadius: 23,
        padding: 19,
        borderWidth: 1,
        borderColor: COLORS.border,
    },

    modalHandle: {
        width: 42,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#ECE9F3',
        alignSelf: 'center',
        marginBottom: 17,
    },

    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },

    modalTitle: {
        color: COLORS.white,
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
    },

    modalSubtitle: {
        color: COLORS.muted,
        fontSize: 9,
        fontFamily: 'Poppins_400Regular',
        marginTop: 3,
    },

    modalClose: {
        width: 35,
        height: 35,
        borderRadius: 10,
        backgroundColor: COLORS.cardLight,
        alignItems: 'center',
        justifyContent: 'center',
    },

    searchContainer: {
        minHeight: 46,
        borderRadius: 12,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        marginBottom: 12,
        gap: 9,
    },

    searchInput: {
        flex: 1,
        color: COLORS.white,
        fontSize: 11,
        fontFamily: 'Poppins_400Regular',
    },

    emptyPicker: {
        color: COLORS.muted,
        textAlign: 'center',
        fontSize: 10,
        fontFamily: 'Poppins_400Regular',
        padding: 25,
    },

    pickerItem: {
        minHeight: 49,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 5,
    },

    pickerItemText: {
        color: COLORS.white,
        fontSize: 10,
        fontFamily: 'Poppins_500Medium',
        flex: 1,
        marginRight: 8,
    },
});
