
import React, { useMemo, useState } from 'react';
import {
    findCourseMatches,
    getCoursesForQualification,
} from '../../src/constants/courseCatalog';
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Accent,
    AppBackground,
    PageTitle,
    PrimaryButton,
    StepHeader,
    StickyFooter,
    Tag,
} from '../../src/ui/kit';
import { Photo } from '../../src/ui/photo';
import { PHOTOS, PhotoName } from '../../src/ui/photos';
import { font, shadow, theme } from '../../src/ui/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
    useOnboarding,
    type QualificationType,
} from '../../src/context/OnboardingContext';
import {
    getStoredToken,
    updateStudentProfile,
} from '../services/api';
import {
    CbcResultsForm,
    KcseResultsForm,
    RatingPicker,
} from '../../src/components/SchoolResultsForm';
import {
    effectiveMeanGrade,
    summarizeCbc,
    summarizeKcse,
} from '../../src/constants/kenyanGrading';

const INTEREST_AREAS = [
    'Agriculture',
    'Arts & Design',
    'Aviation',
    'Business',
    'Education',
    'Engineering',
    'Environmental Science',
    'Finance',
    'Healthcare',
    'Hospitality',
    'Law',
    'Media',
    'Social Sciences',
    'Sports Science',
    'Technology',
];

const DEGREE_CLASSIFICATIONS = [
    'First Class Honours',
    'Second Class Honours (Upper Division)',
    'Second Class Honours (Lower Division)',
    'Pass',
];

const STUDY_YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4+'];

function isScoreInRange(value: unknown, minimum: number, maximum: number) {
    if (value === undefined || value === null || String(value).trim() === '') {
        return false;
    }

    const score = Number(value);
    return Number.isFinite(score) && score >= minimum && score <= maximum;
}

export default function AcademicScreen() {
    const {
        journey,
        qualification,
        setQualification,
        course,
        setCourse,
        yearOfStudy,
        setYearOfStudy,
        kcseGrade,
        setKcseGrade,
        academic,
        setAcademic,
    } = useOnboarding();

    const [isSaving, setIsSaving] = useState(false);

    const updateAcademic = (field: string, value: string) => {
        setAcademic((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const isSchoolJourney =
        journey === 'after-cbc' || journey === 'after-kcse';

    const validCourse =
        getCoursesForQualification(qualification).includes(course);

    const kcseSummary = summarizeKcse(academic.kcseSubjectGrades);
    const cbcSummary = summarizeCbc(academic.cbcLevels);

    // KCSE → mean grade from subject grades; CBC → overall KJSEA level.
    const derivedSchoolGrade =
        journey === 'after-kcse'
            ? effectiveMeanGrade(
                academic.kcseSubjectGrades,
                academic.kcseMeanGrade,
            ) ?? ''
            : journey === 'after-cbc'
                ? cbcSummary.overallLevel?.code ?? ''
                : '';

    const schoolResultsValid =
        journey === 'after-kcse'
            ? kcseSummary.valid
            : journey === 'after-cbc'
                ? cbcSummary.valid && Boolean(academic.seniorPathway)
                : false;

    const schoolScoresValid =
        schoolResultsValid &&
        isScoreInRange(academic.communication, 3, 10) &&
        isScoreInRange(academic.problemSolving, 3, 10);

    const careerScoresValid =
        isScoreInRange(academic.communication, 1, 10) &&
        isScoreInRange(academic.leadership, 1, 10) &&
        isScoreInRange(academic.problemSolving, 1, 10);

    const schoolJourneyValid =
        isSchoolJourney &&
        Boolean(derivedSchoolGrade) &&
        Boolean(academic.interestArea) &&
        schoolScoresValid;

    const universityValid =
        journey === 'university' &&
        qualification !== '' &&
        validCourse &&
        Boolean(yearOfStudy) &&
        Boolean(academic.degreeClassification) &&
        Boolean(academic.interestArea) &&
        careerScoresValid;

    const graduateValid =
        journey === 'graduate' &&
        qualification !== '' &&
        validCourse &&
        Boolean(yearOfStudy) &&
        Boolean(academic.degreeClassification) &&
        Boolean(academic.interestArea) &&
        careerScoresValid;

    const canContinue =
        schoolJourneyValid || universityValid || graduateValid;

    const handleContinue = async () => {
        if (!canContinue || isSaving) return;

        setIsSaving(true);

        try {
            const token = await getStoredToken();

            if (!token) {
                throw new Error(
                    'Your session has expired. Please log in again.'
                );
            }

            const savedQualification =
                journey === 'after-cbc'
                    ? 'cbc'
                    : journey === 'after-kcse'
                        ? 'kcse'
                        : qualification;

            const savedCourse = isSchoolJourney ? '' : course;
            const savedYearOfStudy = isSchoolJourney ? '' : yearOfStudy;

            const existingInterests = Array.isArray(academic.interests)
                ? academic.interests
                : [];

            const selectedInterest = String(
                academic.interestArea ?? ''
            ).trim();

            const interests = selectedInterest
                ? Array.from(
                    new Set([...existingInterests, selectedInterest])
                )
                : existingInterests;

            const savedGrade = isSchoolJourney
                ? derivedSchoolGrade
                : kcseGrade;

            if (isSchoolJourney) {
                setKcseGrade(savedGrade);
            }

            await updateStudentProfile(token, {
                journey,
                qualification: savedQualification || '',
                course: savedCourse || '',
                year_of_study: savedYearOfStudy || '',
                kcse_grade: savedGrade || '',
                academic_information: {
                    ...academic,
                    qualification: savedQualification,
                    course: savedCourse,
                    yearOfStudy: savedYearOfStudy,
                    kcseGrade: savedGrade,
                },
                interests,
            });

            router.push('/onboarding/personality');
        } catch (error) {
            Alert.alert(
                'Academic information not saved',
                error instanceof Error
                    ? error.message
                    : 'Something went wrong. Please try again.'
            );
        } finally {
            setIsSaving(false);
        }
    };

    if (!journey) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.empty}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={42}
                        color="#6952D8"
                    />
                    <Text style={styles.emptyTitle}>
                        Journey not selected
                    </Text>
                    <Text style={styles.emptyText}>
                        Please choose your current stage first.
                    </Text>
                    <Pressable
                        style={styles.chooseButton}
                        onPress={() => router.push('/onboarding/journey')}
                    >
                        <Text style={styles.chooseButtonText}>
                            Choose my journey
                        </Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const validationMessage = canContinue
        ? null
        : journey === 'after-kcse' && !kcseSummary.valid
            ? kcseSummary.problems[0]
            : journey === 'after-cbc' && !cbcSummary.valid
                ? `Add a KJSEA level for: ${cbcSummary.missing.join(', ')}.`
                : journey === 'after-cbc' && !academic.seniorPathway
                    ? 'Choose your Senior School pathway.'
                    : !academic.interestArea
                        ? 'Choose your area of interest.'
                        : 'Complete all required information before continuing.';

    const headerPhoto: PhotoName =
        journey === 'after-cbc'
            ? 'cbc-classroom'
            : journey === 'after-kcse'
              ? 'kcse-student'
              : journey === 'university'
                ? 'laptop-study'
                : 'graduates-group';

    return (
        <AppBackground>
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.header}>
                    <StepHeader
                        onBack={() => router.back()}
                        progress={0.6}
                        label="STEP 3 OF 5"
                        step="3/5"
                    />
                </View>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="always"
                    contentContainerStyle={styles.content}
                >
                    <Photo photo={headerPhoto} height={150} />
                    <View style={{ marginTop: 16 }}>
                        <Tag>ACADEMIC PROFILE</Tag>
                    </View>
                    <PageTitle>
                        Tell us about your <Accent>education</Accent>.
                    </PageTitle>
                    <Text style={styles.subtitle}>
                        We&apos;ll use this alongside your interests, strengths and personality.
                    </Text>

                        {isSchoolJourney && (
                            <View style={styles.card}>
                                <CardHeader
                                    icon="school-outline"
                                    title={
                                        journey === 'after-cbc'
                                            ? 'Your CBC background'
                                            : 'Your secondary education'
                                    }
                                    subtitle={
                                        journey === 'after-cbc'
                                            ? 'Junior School (Grade 9) KJSEA results.'
                                            : 'Your KCSE certificate, subject by subject.'
                                    }
                                />

                                {journey === 'after-cbc' ? (
                                    <CbcResultsForm
                                        academic={academic}
                                        setAcademic={setAcademic}
                                    />
                                ) : (
                                    <KcseResultsForm
                                        academic={academic}
                                        setAcademic={setAcademic}
                                    />
                                )}

                                <Text style={styles.label}>Area of interest</Text>
                                <InterestPicker
                                    value={String(academic.interestArea ?? '')}
                                    onChange={(value) =>
                                        updateAcademic('interestArea', value)
                                    }
                                />

                                <Text style={styles.label}>
                                    How would you rate your communication?
                                </Text>
                                <RatingPicker
                                    min={3}
                                    max={10}
                                    value={academic.communication}
                                    onChange={(value) =>
                                        updateAcademic('communication', value)
                                    }
                                />

                                <Text style={styles.label}>
                                    How would you rate your problem solving?
                                </Text>
                                <RatingPicker
                                    min={3}
                                    max={10}
                                    value={academic.problemSolving}
                                    onChange={(value) =>
                                        updateAcademic('problemSolving', value)
                                    }
                                />
                                <Text style={styles.fieldHint}>
                                    3 = still developing, 10 = very strong.
                                </Text>
                            </View>
                        )}

                        {(journey === 'university' || journey === 'graduate') && (
                            <View style={styles.card}>
                                <CardHeader
                                    icon={
                                        journey === 'university'
                                            ? 'school-outline'
                                            : 'briefcase-outline'
                                    }
                                    title={
                                        journey === 'university'
                                            ? 'Your university journey'
                                            : 'Your academic background'
                                    }
                                    subtitle={
                                        journey === 'university'
                                            ? 'Tell us what you are currently studying.'
                                            : 'Tell us what you studied.'
                                    }
                                />

                                <Text style={styles.label}>
                                    {journey === 'university'
                                        ? 'Qualification'
                                        : 'Highest qualification'}
                                </Text>

                                <Options
                                    value={qualification}
                                    onChange={(value) => {
                                        setQualification(value as QualificationType);
                                        setCourse('');
                                    }}
                                    options={[
                                        { label: "Bachelor's Degree", value: 'degree' },
                                        { label: 'Higher Diploma', value: 'higher-diploma' },
                                        { label: 'Diploma', value: 'diploma' },
                                        { label: 'Certificate', value: 'certificate' },
                                        { label: 'Craft Certificate', value: 'craft-certificate' },
                                        { label: 'Artisan Certificate', value: 'artisan-certificate' },
                                        { label: 'Short Courses', value: 'short-course' },
                                    ]}
                                />

                                <Text style={styles.label}>
                                    {journey === 'university'
                                        ? 'Course / programme'
                                        : 'Field of study'}
                                </Text>

                                <CourseSelector
                                    key={qualification}
                                    qualification={qualification}
                                    value={course}
                                    onChange={setCourse}
                                />

                                <Text style={styles.label}>
                                    {journey === 'university'
                                        ? 'Current year of study'
                                        : 'Final year of study'}
                                </Text>

                                <View style={styles.yearRow}>
                                    {STUDY_YEARS.map((year) => {
                                        const selected = yearOfStudy === year;

                                        return (
                                            <Pressable
                                                key={year}
                                                onPress={() => setYearOfStudy(year)}
                                                style={[
                                                    styles.yearButton,
                                                    selected && styles.yearSelected,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.yearText,
                                                        selected && styles.yearTextSelected,
                                                    ]}
                                                >
                                                    {year}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>

                                <Text style={styles.label}>
                                    {journey === 'university'
                                        ? 'Current / expected degree classification'
                                        : 'Degree classification'}
                                </Text>

                                <Options
                                    value={String(
                                        academic.degreeClassification ?? ''
                                    )}
                                    onChange={(value) =>
                                        updateAcademic('degreeClassification', value)
                                    }
                                    options={DEGREE_CLASSIFICATIONS}
                                />

                                <Text style={styles.label}>Area of interest</Text>
                                <InterestPicker
                                    value={String(academic.interestArea ?? '')}
                                    onChange={(value) =>
                                        updateAcademic('interestArea', value)
                                    }
                                />

                                <Text style={styles.label}>Communication score</Text>
                                <ScoreInput
                                    value={String(academic.communication ?? '')}
                                    onChange={(value) =>
                                        updateAcademic('communication', value)
                                    }
                                    placeholder="Enter score from 1 to 10"
                                />
                                <Text style={styles.fieldHint}>
                                    Use a score from 1 to 10.
                                </Text>

                                <Text style={styles.label}>Leadership score</Text>
                                <ScoreInput
                                    value={String(academic.leadership ?? '')}
                                    onChange={(value) =>
                                        updateAcademic('leadership', value)
                                    }
                                    placeholder="Enter score from 1 to 10"
                                />
                                <Text style={styles.fieldHint}>
                                    Use a score from 1 to 10.
                                </Text>

                                <Text style={styles.label}>Problem-solving score</Text>
                                <ScoreInput
                                    value={String(academic.problemSolving ?? '')}
                                    onChange={(value) =>
                                        updateAcademic('problemSolving', value)
                                    }
                                    placeholder="Enter score from 1 to 10"
                                />
                                <Text style={styles.fieldHint}>
                                    Use a score from 1 to 10.
                                </Text>
                            </View>
                        )}

                </ScrollView>

                <StickyFooter reason={validationMessage}>
                    <PrimaryButton
                        title={isSaving ? 'Saving…' : 'Continue'}
                        onPress={handleContinue}
                        disabled={!canContinue}
                        loading={isSaving}
                    />
                </StickyFooter>
            </SafeAreaView>
        </AppBackground>
    );
}

const INTEREST_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
    Agriculture: 'leaf-outline',
    'Arts & Design': 'color-palette-outline',
    Aviation: 'airplane-outline',
    Business: 'briefcase-outline',
    Education: 'library-outline',
    Engineering: 'construct-outline',
    'Environmental Science': 'earth-outline',
    Finance: 'cash-outline',
    Healthcare: 'medkit-outline',
    Hospitality: 'restaurant-outline',
    Law: 'scale-outline',
    Media: 'mic-outline',
    'Social Sciences': 'people-outline',
    'Sports Science': 'football-outline',
    Technology: 'laptop-outline',
};

const INTEREST_PHOTOS: Partial<Record<string, PhotoName>> = {
    Agriculture: 'agriculture',
    Business: 'business',
    Education: 'education',
    Engineering: 'engineering',
    Finance: 'professional',
    Healthcare: 'healthcare',
    'Social Sciences': 'students-group',
    Technology: 'technology',
};

/** Swipeable row of round icons (like a shop's category row). */
function InterestPicker({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.interestRow}
            style={styles.interestScroller}
        >
            {INTEREST_AREAS.map((area) => {
                const selected = value === area;
                return (
                    <Pressable
                        key={area}
                        onPress={() => onChange(area)}
                        style={styles.interest}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                    >
                        <View style={[styles.interestCircle, selected && styles.interestCircleOn]}>
                            {INTEREST_PHOTOS[area] ? (
                                <Image source={PHOTOS[INTEREST_PHOTOS[area]!]} style={styles.interestPhoto} />
                            ) : (
                                <Ionicons
                                    name={INTEREST_ICONS[area] ?? 'star-outline'}
                                    size={24}
                                    color={selected ? theme.primary : theme.body}
                                />
                            )}
                        </View>
                        <Text style={[styles.interestText, selected && styles.interestTextOn]} numberOfLines={2}>
                            {area}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

function ScoreInput({
    value,
    onChange,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}) {
    return (
        <TextInput
            value={value}
            onChangeText={(text) => {
                if (/^\d{0,3}(\.\d{0,2})?$/.test(text)) {
                    onChange(text);
                }
            }}
            placeholder={placeholder}
            placeholderTextColor="#AAA7B2"
            style={styles.scoreInput}
            keyboardType="decimal-pad"
            autoCorrect={false}
        />
    );
}

function CardHeader({
    icon,
    title,
    subtitle,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
}) {
    return (
        <View style={styles.cardHeader}>
            <View style={styles.iconBox}>
                <Ionicons name={icon} size={19} color={theme.primary} />
            </View>
            <View>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardSubtitle}>{subtitle}</Text>
            </View>
        </View>
    );
}

function Options({
    value,
    onChange,
    options,
}: {
    value: string | null;
    onChange: (value: string) => void;
    options: (string | { label: string; value: string })[];
}) {
    return (
        <View style={styles.options}>
            {options.map((item) => {
                const optionValue =
                    typeof item === 'string' ? item : item.value;
                const optionLabel =
                    typeof item === 'string' ? item : item.label;
                const selected = value === optionValue;

                return (
                    <Pressable
                        key={optionValue}
                        onPress={() => onChange(optionValue)}
                        style={[
                            styles.option,
                            selected && styles.optionSelected,
                        ]}
                    >
                        {selected && (
                            <Ionicons
                                name="checkmark"
                                size={14}
                                color="#FFFFFF"
                            />
                        )}
                        <Text
                            style={[
                                styles.optionText,
                                selected && styles.optionTextSelected,
                            ]}
                        >
                            {optionLabel}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

function CourseSelector({
    qualification,
    value,
    onChange,
}: {
    qualification: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const [search, setSearch] = useState(value);

    const matches = useMemo(
        () => findCourseMatches(qualification, search).slice(0, 8),
        [qualification, search]
    );

    const selected = value !== '' && search === value;

    return (
        <View style={{ zIndex: 10 }}>
            <View style={styles.inputContainer}>
                <Ionicons
                    name="search-outline"
                    size={17}
                    color="#8B8499"
                />
                <TextInput
                    value={search}
                    editable={true}
                    onChangeText={(text) => {
                        setSearch(text);
                        onChange('');
                    }}
                    placeholder="Type to search your course"
                    placeholderTextColor="#AAA7B2"
                    style={styles.input}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                />
                {search.length > 0 && (
                    <Pressable
                        onPress={() => {
                            setSearch('');
                            onChange('');
                        }}
                        hitSlop={8}
                    >
                        <Ionicons
                            name="close-circle"
                            size={18}
                            color="#8B8499"
                        />
                    </Pressable>
                )}
            </View>

            {!selected && search.trim().length > 0 && (
                <View style={styles.courseResults}>
                    {matches.length > 0 ? (
                        matches.map((item) => (
                            <Pressable
                                key={item}
                                onPress={() => {
                                    setSearch(item);
                                    onChange(item);
                                }}
                                style={styles.courseResult}
                            >
                                <Text style={styles.optionText}>{item}</Text>
                            </Pressable>
                        ))
                    ) : (
                        <Text style={styles.noCourse}>
                            No matching course found.
                        </Text>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    header: { paddingHorizontal: 20 },
    interestScroller: { marginHorizontal: -16, marginTop: 6 },
    interestRow: { paddingHorizontal: 16, gap: 6, paddingBottom: 4, paddingTop: 2 },
    interest: { width: 72, alignItems: 'center' },
    interestCircle: {
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: theme.card,
        borderWidth: 2,
        borderColor: theme.border,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow.soft,
    },
    interestPhoto: { width: 52, height: 52, borderRadius: 26 },
    interestCircleOn: { borderColor: theme.primary, backgroundColor: theme.primarySoft },
    interestText: { marginTop: 6, fontSize: 10, lineHeight: 13, textAlign: 'center', color: theme.body, fontFamily: font.medium },
    interestTextOn: { color: theme.primary, fontFamily: font.semibold },
    background: { flex: 1 },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(7, 10, 28, 0.78)',
    },
    container: { flex: 1 },
    content: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 30,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 27,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.10)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressArea: { flex: 1, marginLeft: 14 },
    progressTrack: {
        height: 5,
        borderRadius: 5,
        backgroundColor: 'rgba(255,255,255,0.16)',
        overflow: 'hidden',
    },
    progressFill: {
        width: '60%',
        height: '100%',
        backgroundColor: '#7657E8',
        borderRadius: 5,
    },
    progressText: {
        color: '#AAA8B8',
        fontSize: 10,
        fontFamily: 'Poppins_500Medium',
        marginTop: 5,
        letterSpacing: 0.6,
    },
    introduction: { marginBottom: 23 },
    eyebrow: {
        color: '#A995FF',
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 1.4,
        marginBottom: 7,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 27,
        lineHeight: 36,
        fontFamily: 'Poppins_600SemiBold',
    },
    subtitle: { color: theme.muted, fontSize: 13, lineHeight: 20, fontFamily: font.regular, marginTop: 6 },
    card: { backgroundColor: theme.card, borderRadius: 22, padding: 16, marginTop: 16, ...shadow.card },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 19,
    },
    iconBox: {
        width: 38,
        height: 38,
        borderRadius: 13,
        backgroundColor: theme.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    cardTitle: {
        color: '#292637',
        fontSize: 15,
        fontFamily: 'Poppins_600SemiBold',
    },
    cardSubtitle: {
        color: '#898692',
        fontSize: 11,
        fontFamily: 'Poppins_400Regular',
        marginTop: 2,
    },
    label: {
        color: '#302D3D',
        fontSize: 13,
        fontFamily: 'Poppins_600SemiBold',
        marginTop: 16,
        marginBottom: 8,
    },
    options: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    option: {
        minHeight: 41,
        paddingHorizontal: 13,
        borderRadius: 12,
        backgroundColor: '#F7F5FB',
        borderWidth: 1,
        borderColor: '#E3E0E9',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 4,
    },
    optionSelected: {
        backgroundColor: '#6952D8',
        borderColor: '#6952D8',
    },
    optionText: {
        color: '#625C70',
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
    },
    optionTextSelected: { color: '#FFFFFF' },
    completedBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F9F8',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#D2EAE7',
        padding: 12,
    },
    completedIcon: {
        width: 32,
        height: 32,
        borderRadius: 11,
        backgroundColor: '#42B8B2',
        alignItems: 'center',
        justifyContent: 'center',
    },
    completedContent: { marginLeft: 9 },
    completedTitle: {
        color: '#216E69',
        fontSize: 12,
        fontFamily: 'Poppins_600SemiBold',
    },
    completedText: {
        color: '#6C8582',
        fontSize: 10,
        fontFamily: 'Poppins_400Regular',
        marginTop: 2,
    },
    inputContainer: {
        height: 49,
        borderRadius: 13,
        borderWidth: 1,
        borderColor: '#E3E0E9',
        backgroundColor: '#FAF9FC',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    input: {
        flex: 1,
        height: 49,
        marginLeft: 9,
        color: '#292637',
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
    },
    yearRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    yearButton: {
        height: 40,
        paddingHorizontal: 13,
        borderRadius: 11,
        backgroundColor: '#F7F5FB',
        borderWidth: 1,
        borderColor: '#E3E0E9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    yearSelected: {
        backgroundColor: '#42B8B2',
        borderColor: '#42B8B2',
    },
    yearText: {
        color: '#625C70',
        fontSize: 12,
        fontFamily: 'Poppins_500Medium',
    },
    yearTextSelected: { color: '#FFFFFF' },
    validation: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(112,83,215,0.13)',
        borderRadius: 13,
        padding: 11,
        marginTop: 14,
    },
    validationText: {
        flex: 1,
        color: '#C0B8DB',
        fontSize: 11,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
        marginLeft: 7,
    },
    buttonWrapper: {
        height: 57,
        borderRadius: 16,
        overflow: 'hidden',
        marginTop: 16,
    },
    activeButton: {
        flex: 1,
        backgroundColor: '#6952D8',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: 20,
        paddingRight: 7,
    },
    disabledButton: {
        flex: 1,
        backgroundColor: '#5D5B64',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: 20,
        paddingRight: 7,
    },
    continueText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
    },
    arrowCircle: {
        width: 43,
        height: 43,
        borderRadius: 22,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    arrowCircleDisabled: {
        width: 43,
        height: 43,
        borderRadius: 22,
        backgroundColor: '#77757D',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bottomText: {
        color: '#77788A',
        fontSize: 10,
        fontFamily: 'Poppins_400Regular',
        textAlign: 'center',
        marginTop: 9,
    },
    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 35,
    },
    emptyTitle: {
        color: '#292637',
        fontSize: 20,
        fontFamily: 'Poppins_600SemiBold',
        marginTop: 13,
    },
    emptyText: {
        color: '#777381',
        fontSize: 11,
        fontFamily: 'Poppins_400Regular',
        textAlign: 'center',
        marginTop: 7,
    },
    chooseButton: {
        backgroundColor: '#6952D8',
        borderRadius: 14,
        paddingHorizontal: 20,
        paddingVertical: 13,
        marginTop: 20,
    },
    chooseButtonText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
    },
    fieldHint: {
        color: '#898692',
        fontSize: 11,
        lineHeight: 16,
        fontFamily: 'Poppins_400Regular',
        marginTop: 4,
    },
    scoreInput: {
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E3E0E9',
        backgroundColor: '#FAF9FC',
        paddingHorizontal: 13,
        color: '#292637',
        fontSize: 13,
        fontFamily: 'Poppins_400Regular',
    },
    courseResults: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E3E0E9',
        borderRadius: 12,
        marginTop: 5,
        overflow: 'hidden',
    },
    courseResult: {
        paddingVertical: 12,
        paddingHorizontal: 13,
        borderBottomWidth: 1,
        borderBottomColor: '#F0EDF4',
    },
    noCourse: {
        padding: 12,
        color: '#8B8499',
        fontSize: 11,
    },
});
