
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
} from 'react-native';
import { AppBackground } from '../../src/ui/kit';
import { router } from 'expo-router';

import InstitutionList from '../../src/components/InstitutionList';
import CourseSearch from '../../src/components/CourseSearch';
import { checkCourseQualification } from '../../src/constants/courseSearch';
import { PhotoBanner, PhotoCard } from '../../src/ui/photo';
import { PhotoName } from '../../src/ui/photos';

const POPULAR_COURSES: {
  course: string;
  search: string;
  subtitle: string;
  photo: PhotoName;
  badge: string;
  tone: 'primary' | 'gold' | 'red' | 'good';
}[] = [
  { course: 'BSc Nursing', search: 'nursing', subtitle: 'Health · Degree', photo: 'healthcare', badge: 'HIGH DEMAND', tone: 'red' },
  { course: 'BSc Computer Science', search: 'computer science', subtitle: 'Technology · Degree', photo: 'technology', badge: 'POPULAR', tone: 'gold' },
  { course: 'Bachelor of Commerce', search: 'commerce', subtitle: 'Business · Degree', photo: 'business', badge: 'TOP PICK', tone: 'primary' },
  { course: 'Bachelor of Civil Engineering', search: 'civil engineering', subtitle: 'Engineering · Degree', photo: 'engineering', badge: 'IN DEMAND', tone: 'good' },
  { course: 'BSc Agriculture', search: 'agriculture', subtitle: 'Agriculture · Degree', photo: 'agriculture', badge: 'GROWING', tone: 'good' },
  { course: 'Bachelor of Education (Science)', search: 'education science', subtitle: 'Education · Degree', photo: 'education', badge: 'POPULAR', tone: 'gold' },
];
import { useOnboarding } from '../../src/context/OnboardingContext';
import PersonalityReport from '../../src/components/PersonalityReport';

import {
  AssessmentHistoryItem,
  getAssessmentHistory,
  logoutStudent,
} from '../services/api';

const backgroundImage = require('../../assets/images/backgrounds/patterns3.jpeg');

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

function DashboardCard({
  title,
  description,
  action,
  onPress,
  accent = COLORS.teal,
}: {
  title: string;
  description: string;
  action?: string;
  onPress?: () => void;
  accent?: string;
}) {
  return (
    <View style={styles.card}>
      <View style={[styles.accent, { backgroundColor: accent }]} />

      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>

        {action && onPress && (
          <Pressable
            onPress={onPress}
            style={({ pressed }) => [
              styles.cardAction,
              pressed && styles.pressedAction,
            ]}
          >
            <Text style={styles.cardActionText}>{action} →</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ReadinessProgress({
  percentage,
  completed,
  career,
  cv,
  skills,
}: {
  percentage: number;
  completed: number;
  career: boolean;
  cv: boolean;
  skills: boolean;
}) {
  return (
    <View style={styles.progressCard}>
      <View style={styles.progressHeader}>
        <View style={styles.progressHeadingGroup}>
          <Text style={styles.progressTitle}>
            Your career preparation journey
          </Text>

          <Text style={styles.progressDescription}>
            {completed} of 3 preparation milestones completed
          </Text>
        </View>

        <Text style={styles.progressPercentage}>
          {percentage}%
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${percentage}%` },
          ]}
        />
      </View>

      <View style={styles.progressMilestones}>
        <Text
          style={[
            styles.progressMilestone,
            career && styles.progressComplete,
          ]}
        >
          Career direction
        </Text>

        <Text
          style={[
            styles.progressMilestone,
            cv && styles.progressComplete,
          ]}
        >
          CV profile
        </Text>

        <Text
          style={[
            styles.progressMilestone,
            skills && styles.progressComplete,
          ]}
        >
          Skills assessment
        </Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [searchSeed, setSearchSeed] = useState('');
  const [searchY, setSearchY] = useState(0);

  const openCourse = (query: string) => {
    setSearchSeed(query);
    scrollRef.current?.scrollTo({ y: Math.max(searchY - 12, 0), animated: true });
  };

  const {
    name,
    journey,
    qualification,
    course,
    yearOfStudy,
    kcseGrade,
    academic,
    personality,
    personalityDescription,
    hobbies,
    cvId,
    cvFilename,
    recommendedCourse,
    recommendedCareer,
    skillGapAssessment,
    resetOnboarding,
  } = useOnboarding();

  const [assessmentHistory, setAssessmentHistory] =
    useState<AssessmentHistoryItem[]>([]);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  // Load saved assessment history.
  useEffect(() => {
    let isMounted = true;

    const loadAssessmentHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError('');

        const response = await getAssessmentHistory();

        if (isMounted) {
          setAssessmentHistory(response.results || []);
        }
      } catch (error) {
        if (isMounted) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : 'Unable to load assessment history.',
          );
        }
      } finally {
        if (isMounted) {
          setHistoryLoading(false);
        }
      }
    };

    loadAssessmentHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  // Logout.
  const performLogout = async () => {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await logoutStudent();
    } catch (error) {
      console.warn('Server logout request failed:', error);
    } finally {
      resetOnboarding();
      router.replace('/auth/login');
      setLoggingOut(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log out',
      'Are you sure you want to log out of your account?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: () => {
            void performLogout();
          },
        },
      ],
    );
  };

  // Student profile information.
  const displayName = name?.trim() || 'there';

  const interest =
    academic.interestArea ||
    (academic.interests?.length
      ? academic.interests.join(', ')
      : '') ||
    hobbies ||
    'Not yet provided';

  const academicCourse =
    course ||
    academic.currentCourse ||
    academic.completedCourse ||
    '';

  const studyYear =
    yearOfStudy ||
    academic.yearOfStudy ||
    '';

  // Personality report data.
  const personalityTraits = Array.isArray(personality)
    ? personality
    : [];

  const personalitySummary =
    personalityDescription || '';

  // Employability readiness.
  const hasSkillGapAssessment = Boolean(skillGapAssessment);

  const completedReadinessMilestones = [
    Boolean(recommendedCareer),
    Boolean(cvId),
    hasSkillGapAssessment,
  ].filter(Boolean).length;

  const readinessPercentage = Math.round(
    (completedReadinessMilestones / 3) * 100,
  );

  // Navigation.
  const openJourney = () =>
    router.push('/onboarding/journey');

  const openRecommendations = () =>
    router.push('/onboarding/recommendation');

  const openCV = () =>
    router.push('/onboarding/cv-upload');

  const openSkillGap = () =>
    router.push('/onboarding/skill-gap');

  const openAssessmentHistory = () =>
    router.push('/assessment-history');

  // Assessment history helpers.
  const getAssessmentCareer = (
    item: AssessmentHistoryItem,
  ) => {
    const result = item.result_data || {};

    const career =
      result.recommended_career ||
      result.model_prediction;

    return typeof career === 'string' && career.trim()
      ? career
      : 'Career assessment';
  };

  const formatCVFilename = (filename: string) => {
    try {
      return decodeURIComponent(filename);
    } catch {
      return filename;
    }
  };

  const formatAssessmentDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // Reusable personality report.
  const renderPersonalityReport = () => (
    <PersonalityReport
      traits={personalityTraits}
      description={personalitySummary}
    />
  );

  // Assessment history section.
  const renderAssessmentHistory = () => (
    <View style={styles.historySection}>
      <Text style={styles.sectionTitle}>
        Your assessment history
      </Text>

      {historyLoading ? (
        <View style={styles.historyMessage}>
          <Text style={styles.historyMessageText}>
            Loading your saved assessments...
          </Text>
        </View>
      ) : historyError ? (
        <View style={styles.historyMessage}>
          <Text style={styles.historyMessageText}>
            {historyError}
          </Text>
        </View>
      ) : assessmentHistory.length === 0 ? (
        <View style={styles.historyMessage}>
          <Text style={styles.historyMessageText}>
            Your completed assessments will appear here.
          </Text>
        </View>
      ) : (
        assessmentHistory.slice(0, 5).map((item) => (
          <View key={item.id} style={styles.historyCard}>
            <View style={styles.historyCardHeader}>
              <Text style={styles.historyCardTitle}>
                {getAssessmentCareer(item)}
              </Text>

              <Text style={styles.historyDate}>
                {formatAssessmentDate(item.created_at)}
              </Text>
            </View>

            <Text style={styles.historyType}>
              {item.assessment_type
                .replace(/_/g, ' ')
                .replace(/\b\w/g, (letter) =>
                  letter.toUpperCase(),
                )}
            </Text>

            {item.cv_analysis?.filename ? (
              <Text style={styles.historyCV}>
                CV: {formatCVFilename(item.cv_analysis.filename)}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </View>
  );

  // Popular courses: photo cards that open the course search.
  const renderPopularCourses = () => {
    const grades = journey === 'after-kcse' ? academic.kcseSubjectGrades : undefined;
    const mean = journey === 'after-kcse' ? String(academic.kcseMeanGrade || '') : undefined;
    return (
      <View style={styles.popularBlock}>
        <View style={styles.popularHeader}>
          <Text style={styles.popularTitle}>Popular courses</Text>
          <Text style={styles.popularHint}>Tap to check</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.popularRow}
          style={styles.popularScroller}
        >
          {POPULAR_COURSES.map((item) => {
            let meta = 'See where to study';
            if (journey === 'after-kcse') {
              const result = checkCourseQualification(item.course, grades, mean);
              meta = result.verdict === 'yes' ? '✓ You qualify' : result.verdict === 'close' ? 'Almost there' : 'Not yet';
            }
            return (
              <PhotoCard
                key={item.course}
                photo={item.photo}
                badge={item.badge}
                badgeTone={item.tone}
                title={item.course}
                subtitle={item.subtitle}
                meta={meta}
                onPress={() => openCourse(item.search)}
              />
            );
          })}
        </ScrollView>
      </View>
    );
  };

  // CBC journey.
  const renderCBC = () => (
    <>
      <Pressable
        onPress={openJourney}
        style={({ pressed }) => [styles.journeyPill, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
      >
        <Text style={styles.journeyPillText}>⇄  Change journey</Text>
      </Pressable>
      <PhotoBanner
        photo="cbc-classroom"
        tag="YOUR DISCOVERY JOURNEY"
        title="Discover what you can become."
        subtitle="Explore your interests, strengths and personality to discover possible learning and career pathways."
        cta="My recommendation"
        onPress={openRecommendations}
        style={styles.heroBanner}
      />

      <Text style={styles.sectionTitle}>
        Your profile
      </Text>

      <View style={styles.infoGrid}>
        <InfoCard
          label="KJSEA overall level"
          value={kcseGrade || 'Not provided'}
        />

        <InfoCard
          label="Senior School pathway"
          value={String(academic.seniorPathway || 'Not chosen')}
        />
      </View>

      <View style={styles.infoGrid}>

        <InfoCard
          label="Interests"
          value={interest}
        />
      </View>

      {renderPersonalityReport()}

      <DashboardCard
        title="Explore career pathways"
        description="Discover careers connected to your interests, abilities and personal strengths."
        action="Explore recommendations"
        onPress={openRecommendations}
      />

      {recommendedCourse ? (
        <View style={styles.institutionsBlock}>
          <Text style={styles.sectionTitle}>
            Recommended course: {recommendedCourse}
          </Text>
          <InstitutionList
            course={recommendedCourse}
            kcseGrades={journey === 'after-kcse' ? academic.kcseSubjectGrades : undefined}
            certificateMeanGrade={journey === 'after-kcse' ? String(academic.kcseMeanGrade || '') : undefined}
            isCbc={journey === 'after-cbc'}
          />
        </View>
      ) : null}

      {renderPopularCourses()}

      <View onLayout={(event) => setSearchY(event.nativeEvent.layout.y)}>
        <CourseSearch
          key={searchSeed}
          initialQuery={searchSeed}
          kcseGrades={journey === 'after-kcse' ? academic.kcseSubjectGrades : undefined}
          certificateMeanGrade={journey === 'after-kcse' ? String(academic.kcseMeanGrade || '') : undefined}
          isCbc={journey === 'after-cbc'}
        />
      </View>

      <DashboardCard
        title="Your next learning steps"
        description="Use your interests and strengths to explore suitable learning directions and future opportunities."
        accent={COLORS.gold}
      />
    </>
  );

  // KCSE journey.
  const renderKCSE = () => (
    <>
      <Pressable
        onPress={openJourney}
        style={({ pressed }) => [styles.journeyPill, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
      >
        <Text style={styles.journeyPillText}>⇄  Change journey</Text>
      </Pressable>
      <PhotoBanner
        photo="kcse-student"
        tag="YOUR NEXT CHAPTER"
        title="Turn your KCSE results into direction."
        subtitle="Explore courses and career opportunities informed by your academic profile, interests and personality."
        cta="My recommendation"
        onPress={openRecommendations}
        style={styles.heroBanner}
      />

      <Text style={styles.sectionTitle}>
        Your academic profile
      </Text>

      <View style={styles.infoGrid}>
        <InfoCard
          label="KCSE mean grade"
          value={kcseGrade || 'Not provided'}
        />

        <InfoCard
          label="Qualification"
          value={qualification || 'Not provided'}
        />
      </View>

      {renderPersonalityReport()}

      <DashboardCard
        title="Recommended courses"
        description={
          recommendedCourse
            ? `Your recommended course: ${recommendedCourse}`
            : 'Explore courses that align with your academic performance and interests.'
        }
        action="View course recommendations"
        onPress={openRecommendations}
      />

      {recommendedCourse ? (
        <View style={styles.institutionsBlock}>
          <Text style={styles.sectionTitle}>
            Recommended course: {recommendedCourse}
          </Text>
          <InstitutionList
            course={recommendedCourse}
            kcseGrades={journey === 'after-kcse' ? academic.kcseSubjectGrades : undefined}
            certificateMeanGrade={journey === 'after-kcse' ? String(academic.kcseMeanGrade || '') : undefined}
            isCbc={journey === 'after-cbc'}
          />
        </View>
      ) : null}

      {renderPopularCourses()}

      <View onLayout={(event) => setSearchY(event.nativeEvent.layout.y)}>
        <CourseSearch
          key={searchSeed}
          initialQuery={searchSeed}
          kcseGrades={journey === 'after-kcse' ? academic.kcseSubjectGrades : undefined}
          certificateMeanGrade={journey === 'after-kcse' ? String(academic.kcseMeanGrade || '') : undefined}
          isCbc={journey === 'after-cbc'}
        />
      </View>

      <DashboardCard
        title="Explore career possibilities"
        description="Understand the career directions connected to your education choices."
        accent={COLORS.gold}
      />
    </>
  );

  // University journey.
  const renderUniversity = () => (
    <>
      <Pressable
        onPress={openJourney}
        style={({ pressed }) => [styles.journeyPill, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
      >
        <Text style={styles.journeyPillText}>⇄  Change journey</Text>
      </Pressable>
      <PhotoBanner
        photo="university-student"
        tag="UNIVERSITY DEVELOPMENT"
        title="Build your career while you study."
        subtitle="Connect your academic background, skills and career interests to opportunities beyond university."
        style={styles.heroBanner}
      />

      <ReadinessProgress
        percentage={readinessPercentage}
        completed={completedReadinessMilestones}
        career={Boolean(recommendedCareer)}
        cv={Boolean(cvId)}
        skills={hasSkillGapAssessment}
      />

      <Text style={styles.sectionTitle}>
        Your academic profile
      </Text>

      <View style={styles.infoGrid}>
        <InfoCard
          label="Current course"
          value={academicCourse || 'Not provided'}
        />

        <InfoCard
          label="Year of study"
          value={studyYear || 'Not provided'}
        />
      </View>

      {renderPersonalityReport()}

      <DashboardCard
        title="Career direction"
        description={
          recommendedCareer
            ? `Your recommended career: ${recommendedCareer}`
            : 'Get career recommendations based on your academic and personal profile.'
        }
        action="View career recommendation"
        onPress={openRecommendations}
      />

      <DashboardCard
        title="CV and professional profile"
        description={
          cvId
            ? `CV uploaded: ${cvFilename || 'Your CV is available'}`
            : 'Upload your CV to evaluate your professional profile and identify areas to improve.'
        }
        action={
          cvId
            ? 'Review CV skill assessment'
            : 'Upload your CV'
        }
        onPress={cvId ? openSkillGap : openCV}
        accent={COLORS.gold}
      />

      <DashboardCard
        title="Skills development"
        description={
          hasSkillGapAssessment
            ? 'Your CV-based skill-gap assessment is available.'
            : 'Identify skills evidenced in your CV and areas that need further development.'
        }
        action={
          hasSkillGapAssessment
            ? 'View skill-gap assessment'
            : undefined
        }
        onPress={
          hasSkillGapAssessment
            ? openSkillGap
            : undefined
        }
      />

      <DashboardCard
        title="Employability readiness"
        description="See your career preparation progress and the areas you can strengthen."
        action="View readiness"
        onPress={() => router.push('/(tabs)/readiness')}
        accent={COLORS.gold}
      />
    </>
  );

  // Graduate journey.
  const renderGraduate = () => (
    <>
      <Pressable
        onPress={openJourney}
        style={({ pressed }) => [styles.journeyPill, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
      >
        <Text style={styles.journeyPillText}>⇄  Change journey</Text>
      </Pressable>
      <PhotoBanner
        photo="graduate-celebrate"
        tag="GRADUATE CAREER DEVELOPMENT"
        title="Move from qualification to opportunity."
        subtitle="Evaluate your professional profile, identify career opportunities and understand the skills you need to strengthen."
        style={styles.heroBanner}
      />

      <ReadinessProgress
        percentage={readinessPercentage}
        completed={completedReadinessMilestones}
        career={Boolean(recommendedCareer)}
        cv={Boolean(cvId)}
        skills={hasSkillGapAssessment}
      />

      <Text style={styles.sectionTitle}>
        Your professional profile
      </Text>

      <View style={styles.infoGrid}>
        <InfoCard
          label="Qualification"
          value={qualification || 'Not provided'}
        />

        <InfoCard
          label="Completed course"
          value={academicCourse || 'Not provided'}
        />
      </View>

      {renderPersonalityReport()}

      <DashboardCard
        title="Career recommendation"
        description={
          recommendedCareer
            ? `Your recommended career: ${recommendedCareer}`
            : 'Discover career opportunities aligned with your qualifications and profile.'
        }
        action="View career recommendation"
        onPress={openRecommendations}
      />

      <DashboardCard
        title="CV evaluation"
        description={
          cvId
            ? `CV uploaded: ${cvFilename || 'Your CV is available'}`
            : 'Upload your CV to evaluate your professional profile and career evidence.'
        }
        action={
          cvId
            ? 'Review CV assessment'
            : 'Upload your CV'
        }
        onPress={cvId ? openSkillGap : openCV}
        accent={COLORS.gold}
      />

      <DashboardCard
        title="Skills gap analysis"
        description={
          hasSkillGapAssessment
            ? 'Your skills assessment is available. Review identified strengths and development areas.'
            : 'Identify skills evidenced in your CV and the areas to strengthen for your desired career.'
        }
        action={
          hasSkillGapAssessment
            ? 'View assessment'
            : undefined
        }
        onPress={
          hasSkillGapAssessment
            ? openSkillGap
            : undefined
        }
      />

      <DashboardCard
        title="Employability readiness"
        description="See your career preparation progress and the areas you can strengthen."
        action="View readiness"
        onPress={() => router.push('/(tabs)/readiness')}
        accent={COLORS.gold}
      />
    </>
  );

  // Select the correct journey.
  const renderContent = () => {
    switch (journey) {
      case 'after-cbc':
        return renderCBC();

      case 'after-kcse':
        return renderKCSE();

      case 'university':
        return renderUniversity();

      case 'graduate':
        return renderGraduate();

      default:
        return (
          <View style={styles.emptyState}>
            <Text style={styles.heroTitle}>
              Welcome to your career journey.
            </Text>

            <Text style={styles.heroDescription}>
              Select your current learning or career stage to get started.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressedButton,
              ]}
              onPress={openJourney}
            >
              <Text style={styles.primaryButtonText}>
                Choose your journey
              </Text>
            </Pressable>
          </View>
        );
    }
  };

  // Main dashboard.
  return (
    <AppBackground
      source={backgroundImage}
      style={styles.screen}
      resizeMode="cover"
    >
      <View style={styles.screenOverlay}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={COLORS.background}
        />

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.topBar}>
            <View>
              <Text style={styles.brand}>
                CAREER INTELLIGENCE
              </Text>

              <Text style={styles.welcome}>
                Hello, {displayName}
              </Text>
            </View>

            <Pressable
              onPress={handleLogout}
              disabled={loggingOut}
              style={({ pressed }) => [
                styles.profileCircle,
                pressed && styles.pressedProfile,
                loggingOut && styles.profileDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Log out of your account"
            >
              <Text style={styles.profileInitial}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </Pressable>
          </View>

          {renderContent()}

          <DashboardCard
            title="View all assessments"
            description="Open your complete assessment history and review the detailed results of previous assessments."
            action="View assessment history"
            onPress={openAssessmentHistory}
            accent={COLORS.gold}
          />

          {renderAssessmentHistory()}

          <Pressable
            onPress={openJourney}
            style={({ pressed }) => [
              styles.changeJourney,
              pressed && styles.pressedChangeJourney,
            ]}
          >
            <Text style={styles.changeJourneyText}>
              Change journey
            </Text>
          </Pressable>

          <Text style={styles.footer}>
            Career Intelligence & Employability Readiness
          </Text>
        </ScrollView>
      </View>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  heroBanner: { marginBottom: 22 },
  popularBlock: { marginBottom: 6 },
  popularHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  popularTitle: { fontSize: 17, color: '#1E1B2E', fontFamily: 'Poppins_600SemiBold' },
  popularHint: { fontSize: 11.5, color: '#5B47E0', fontFamily: 'Poppins_500Medium' },
  popularScroller: { marginHorizontal: -20 },
  popularRow: { paddingHorizontal: 20, gap: 12, paddingBottom: 10, paddingTop: 2 },
  journeyPill: {
    alignSelf: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE9F3',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    marginBottom: 10,
  },
  journeyPillText: {
    color: '#5B47E0',
    fontSize: 12,
    fontFamily: 'Poppins_600SemiBold',
  },
  institutionsBlock: {
    marginBottom: 18,
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  screenOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 110,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  brand: {
    color: COLORS.tealLight,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 7,
  },

  welcome: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '800',
  },

  profileCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: COLORS.teal,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.tealLight,
  },

  profileInitial: {
    color: COLORS.onAccent,
    fontSize: 19,
    fontWeight: '800',
  },

  pressedProfile: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },

  profileDisabled: {
    opacity: 0.5,
  },

  hero: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },

  eyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 13,
  },

  heroTitle: {
    color: COLORS.white,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    marginBottom: 12,
  },

  heroDescription: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
  },

  sectionTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },

  infoGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 15,
  },

  infoCard: {
    flex: 1,
    minHeight: 91,
    padding: 15,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 8,
  },

  infoValue: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },

  card: {
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    marginBottom: 15,
    minHeight: 108,
  },

  accent: {
    width: 5,
  },

  cardContent: {
    flex: 1,
    padding: 18,
  },

  cardTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },

  cardDescription: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
  },

  cardAction: {
    alignSelf: 'flex-start',
    marginTop: 13,
    paddingVertical: 9,
    paddingHorizontal: 13,
    backgroundColor: '#E2F5F3',
    borderWidth: 1,
    borderColor: '#BFE6E2',
    borderRadius: 8,
  },

  cardActionText: {
    color: COLORS.tealLight,
    fontSize: 12,
    fontWeight: '800',
  },

  pressedAction: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  progressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 23,
  },

  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    gap: 10,
  },

  progressHeadingGroup: {
    flex: 1,
  },

  progressTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 5,
  },

  progressDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  progressPercentage: {
    color: COLORS.gold,
    fontSize: 21,
    fontWeight: '800',
  },

  progressTrack: {
    height: 7,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#ECE9F3',
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: COLORS.teal,
  },

  progressMilestones: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 11,
  },

  progressMilestone: {
    color: COLORS.muted,
    fontSize: 10,
    flex: 1,
  },

  progressComplete: {
    color: COLORS.tealLight,
    fontWeight: '700',
  },

  emptyState: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  primaryButton: {
    backgroundColor: COLORS.teal,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 22,
  },

  primaryButtonText: {
    color: COLORS.onAccent,
    fontSize: 14,
    fontWeight: '800',
  },

  pressedButton: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },

  historySection: {
    marginTop: 18,
    marginBottom: 10,
  },

  historyMessage: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
  },

  historyMessageText: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
  },

  historyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
  },

  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },

  historyCardTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },

  historyDate: {
    color: COLORS.tealLight,
    fontSize: 11,
  },

  historyType: {
    color: COLORS.gold,
    fontSize: 12,
    marginTop: 6,
    textTransform: 'capitalize',
  },

  historyCV: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  changeJourney: {
    alignSelf: 'center',
    padding: 12,
    marginTop: 12,
  },

  changeJourneyText: {
    color: COLORS.tealLight,
    fontSize: 13,
    fontWeight: '700',
  },

  pressedChangeJourney: {
    opacity: 0.7,
  },

  footer: {
    textAlign: 'center',
    color: '#8A869A',
    fontSize: 10,
    marginTop: 15,
  },
});
