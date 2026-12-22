
from pathlib import Path
import uuid

import joblib
import pandas as pd

from django.conf import settings
from django.shortcuts import get_object_or_404

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from cv_analysis.models import CVAnalysis
from cv_analysis.skills_assessment import assess_cv_skills

from .models import AssessmentHistory


# ============================================================
# MODEL LOADING
# ============================================================

MODEL_DIR = Path(settings.BASE_DIR).parent / "models"


def load_model(filename):
    model_path = MODEL_DIR / filename

    if not model_path.exists():
        raise FileNotFoundError(
            f"Model file not found: {model_path}"
        )

    return joblib.load(model_path)


course_model = load_model(
    "Dataset1_Course_Recommendation_model.joblib"
)

career_model = load_model(
    "Dataset2_Career_Prediction_model.joblib"
)

skill_gap_model = load_model(
    "Dataset3_Skill_Gap_Analysis_model.joblib"
)

# Retained for compatibility with the existing project.
# The corrected readiness assessment uses evidence-based scoring.
readiness_model = load_model(
    "Dataset4_Career_Readiness_model.joblib"
)


# ============================================================
# SHARED HELPERS
# ============================================================

def missing_fields(data, fields):
    return [
        field
        for field in fields
        if field not in data
    ]


def error_response(
    error,
    code=status.HTTP_400_BAD_REQUEST
):
    return Response(
        {"error": str(error)},
        status=code
    )


def save_assessment_history(
    user,
    assessment_type,
    input_data,
    result_data,
    cv_analysis=None,
):
    """
    Save an assessment against the authenticated user.
    """

    return AssessmentHistory.objects.create(
        user=user,
        assessment_type=assessment_type,
        input_data=input_data,
        result_data=result_data,
        cv_analysis=cv_analysis,
    )


# ============================================================
# API STATUS
# ============================================================

@api_view(["GET"])
def api_status(request):
    return Response({
        "message": "AI Career Intelligence API is running.",
        "models_loaded": True,
        "available_services": [
            "course_recommendation",
            "career_prediction",
            "career_prediction_with_cv",
            "cv_evidence_assessment",
            "skill_gap_analysis",
            "career_readiness",
            "assessment_history",
        ],
    })


# ============================================================
# 1. COURSE RECOMMENDATION
# CBC / KCSE JOURNEY
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def recommend_course(request):

    fields = [
        "Education_Level",
        "KCSE_Grade",
        "Interest_Area",
        "Personality",
        "Math",
        "English",
        "Science",
        "Communication",
        "Problem_Solving",
    ]

    missing = missing_fields(
        request.data,
        fields
    )

    if missing:
        return Response(
            {
                "error": "Some required fields are missing.",
                "missing_fields": missing,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        student_data = {
            field: request.data[field]
            for field in fields
        }

        student_data["KCSE_Grade"] = (
            str(student_data["KCSE_Grade"])
            .strip()
            .upper()
        )

        for field in [
            "Math",
            "English",
            "Science",
            "Communication",
            "Problem_Solving",
        ]:
            student_data[field] = float(
                student_data[field]
            )

        prediction = course_model.predict(
            pd.DataFrame([student_data])
        )[0]

        result_data = {"recommended_course": str(prediction)}
        save_assessment_history(
            request.user,
            AssessmentHistory.AssessmentType.COURSE_RECOMMENDATION,
            student_data,
            result_data,
        )
        return Response(result_data)

    except (ValueError, TypeError) as error:
        return error_response(
            f"Invalid input: {error}"
        )


# ============================================================
# 2. CAREER PREDICTION
# UNIVERSITY / GRADUATE JOURNEY
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def predict_career(request):

    fields = [
        "Current_Course",
        "Year",
        "Degree_Classification",
        "Interest_Area",
        "Personality",
        "Communication",
        "Leadership",
        "Problem_Solving",
    ]

    missing = missing_fields(
        request.data,
        fields
    )

    if missing:
        return Response(
            {
                "error": "Some required fields are missing.",
                "missing_fields": missing,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        data = {
            field: request.data[field]
            for field in fields
        }

        data["Year"] = float(data["Year"])

        for field in [
            "Communication",
            "Leadership",
            "Problem_Solving",
        ]:
            data[field] = float(data[field])

        prediction = career_model.predict(
            pd.DataFrame([data])
        )[0]

        result_data = {"recommended_career": str(prediction)}
        save_assessment_history(
            request.user,
            AssessmentHistory.AssessmentType.CAREER_PREDICTION,
            data,
            result_data,
        )
        return Response(result_data)

    except (ValueError, TypeError) as error:
        return error_response(
            f"Invalid input: {error}"
        )


# ============================================================
# 3. CV-AWARE CAREER PREDICTION
# UNIVERSITY / GRADUATE JOURNEY
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def predict_career_with_cv(request):
    """
    Generate a career prediction using the existing trained
    career model, then assess CV evidence against that career.

    The CV is not added to the trained model's input features.
    CV evidence is assessed separately.
    """

    fields = [
        "Current_Course",
        "Year",
        "Degree_Classification",
        "Interest_Area",
        "Personality",
        "Communication",
        "Leadership",
        "Problem_Solving",
    ]

    missing = missing_fields(
        request.data,
        fields + ["cv_id"]
    )

    if missing:
        return Response(
            {
                "error": "Some required fields are missing.",
                "missing_fields": missing,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        parsed_cv_id = uuid.UUID(
            str(request.data["cv_id"])
        )

    except (ValueError, TypeError, AttributeError):
        return Response(
            {
                "error": "The supplied CV ID is invalid."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    cv_record = get_object_or_404(
        CVAnalysis,
        id=parsed_cv_id,
        user=request.user
    )

    if cv_record.status != CVAnalysis.Status.COMPLETED:
        return Response(
            {
                "error": "This CV has not completed processing."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        data = {
            field: request.data[field]
            for field in fields
        }

        data["Year"] = float(data["Year"])

        for field in [
            "Communication",
            "Leadership",
            "Problem_Solving",
        ]:
            data[field] = float(data[field])

        prediction = str(
            career_model.predict(
                pd.DataFrame([data])
            )[0]
        )

        cv_evidence = assess_cv_skills(
            cv_record,
            prediction
        )

        result_data = {
            "recommended_career": prediction,
            "model_prediction": prediction,
            "cv_evidence_assessment": cv_evidence,
            "recommendation_method": (
                "trained_career_model_with_separate_cv_evidence"
            ),
            "interpretation_note": (
                "The career prediction is generated by the "
                "existing trained model. CV evidence is assessed "
                "separately and does not change the model "
                "prediction. Skills not evidenced in the CV "
                "should not be interpreted as skills the "
                "candidate lacks."
            ),
        }
        save_assessment_history(
            request.user,
            AssessmentHistory.AssessmentType.CAREER_PREDICTION_WITH_CV,
            {**data, "cv_id": str(cv_record.id)},
            result_data,
            cv_analysis=cv_record,
        )
        return Response(result_data, status=status.HTTP_200_OK)

    except (ValueError, TypeError) as error:
        return error_response(
            f"Invalid input: {error}"
        )

    except Exception:
        return Response(
            {
                "error": (
                    "Unable to generate the CV-aware career "
                    "recommendation. Please try again."
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ============================================================
# 4. SKILL-GAP ANALYSIS
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def analyze_skill_gap(request):

    fields = [
        "Desired_Career",
        "Current_Skill",
        "Missing_Skill",
        "Recommended_Certification",
    ]

    missing = missing_fields(
        request.data,
        fields
    )

    if missing:
        return Response(
            {
                "error": "Some required fields are missing.",
                "missing_fields": missing,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        data = {
            field: str(request.data[field]).strip()
            for field in fields
        }

        career = data["Desired_Career"]
        current = data["Current_Skill"]
        missing_skill = data["Missing_Skill"]
        certification = data["Recommended_Certification"]

        data.update({
            "Career_Length": len(career),
            "Current_Skill_Length": len(current),
            "Missing_Skill_Length": len(missing_skill),
            "Certification_Length": len(certification),

            "Career_Word_Count": len(career.split()),
            "Current_Skill_Word_Count": len(current.split()),
            "Missing_Skill_Word_Count": len(missing_skill.split()),
            "Certification_Word_Count": len(certification.split()),

            "Skill_Length_Difference": (
                len(missing_skill) - len(current)
            ),

            "Total_Skill_Text_Length": (
                len(current)
                + len(missing_skill)
                + len(certification)
            ),

            "Career_CurrentSkill": (
                f"{career} | {current}"
            ),

            "Career_MissingSkill": (
                f"{career} | {missing_skill}"
            ),

            "Current_MissingSkill": (
                f"{current} | {missing_skill}"
            ),

            "Career_Certification": (
                f"{career} | {certification}"
            ),

            "Missing_Certification": (
                f"{missing_skill} | {certification}"
            ),

            "CurrentSkill_Certification": (
                f"{current} | {certification}"
            ),

            "Complete_Skill_Profile": (
                f"{career} | {current} | "
                f"{missing_skill} | {certification}"
            ),
        })

        prediction = skill_gap_model.predict(
            pd.DataFrame([data])
        )[0]

        result_data = {"skill_gap_level": str(prediction)}
        save_assessment_history(
            request.user,
            AssessmentHistory.AssessmentType.SKILL_GAP_ANALYSIS,
            data,
            result_data,
        )
        return Response(result_data)

    except (ValueError, TypeError) as error:
        return error_response(
            f"Invalid input: {error}"
        )


# ============================================================
# 5. EMPLOYABILITY READINESS ASSESSMENT
# EVIDENCE-BASED SCORING
# ============================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def assess_readiness(request):
    """
    Evidence-based employability readiness assessment.

    CV quality, communication and leadership are retrieved from
    the authenticated student's saved records.

    Student inputs:
    - Certification
    - Internship
    - Industrial_Attachment

    Total score: 100 marks.
    """

    try:
        # 1. Validate student-submitted information.

        certification = str(
            request.data.get("Certification", "")
        ).strip()

        internship = str(
            request.data.get("Internship", "")
        ).strip().title()

        industrial_attachment = str(
            request.data.get("Industrial_Attachment", "")
        ).strip().title()

        missing = []

        if not certification:
            missing.append("Certification")

        if internship not in ["Yes", "No"]:
            missing.append("Internship")

        if industrial_attachment not in ["Yes", "No"]:
            missing.append("Industrial_Attachment")

        if missing:
            return Response(
                {
                    "error": (
                        "Complete the required readiness information."
                    ),
                    "missing_fields": missing,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 2. Retrieve the authenticated student's profile.

        try:
            profile = request.user.student_profile

        except Exception:
            return Response(
                {
                    "error": (
                        "Your student profile could not be found."
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        academic_information = (
            profile.academic_information
            if isinstance(profile.academic_information, dict)
            else {}
        )

        # 3. Retrieve communication and leadership scores.

        communication = academic_information.get(
            "communication"
        )

        leadership = academic_information.get(
            "leadership"
        )

        missing_evidence = []

        if communication in [None, ""]:
            missing_evidence.append("Communication score")

        if leadership in [None, ""]:
            missing_evidence.append("Leadership score")

        if missing_evidence:
            return Response(
                {
                    "error": (
                        "Your existing academic profile is missing "
                        "information required for this assessment. "
                        "Please update your academic profile."
                    ),
                    "missing_fields": missing_evidence,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        communication = float(communication)
        leadership = float(leadership)

        if not 1 <= communication <= 10:
            raise ValueError(
                "Communication score must be between 1 and 10."
            )

        if not 1 <= leadership <= 10:
            raise ValueError(
                "Leadership score must be between 1 and 10."
            )

        # 4. Retrieve the latest completed CV belonging to this user.

        latest_cv = (
            CVAnalysis.objects
            .filter(
                user=request.user,
                status=CVAnalysis.Status.COMPLETED,
            )
            .order_by("-created_at")
            .first()
        )

        if not latest_cv:
            return Response(
                {
                    "error": (
                        "Upload and complete your CV analysis "
                        "before submitting your readiness assessment."
                    ),
                    "missing_fields": [
                        "Completed CV analysis"
                    ],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        analysis_results = (
            latest_cv.analysis_results
            if isinstance(latest_cv.analysis_results, dict)
            else {}
        )

        cv_quality = analysis_results.get("total_score")

        if cv_quality is None:
            return Response(
                {
                    "error": (
                        "Your latest CV analysis does not contain "
                        "a quality score. Please upload your CV again."
                    ),
                    "missing_fields": ["CV quality score"],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        cv_quality = float(cv_quality)

        if not 0 <= cv_quality <= 100:
            raise ValueError(
                "The CV quality score must be between 0 and 100."
            )

        # 5. Calculate readiness score out of 100.

        score_breakdown = {
            "CV_Quality": round(
                (cv_quality / 100) * 30, 2
            ),

            "Certification": (
                10 if certification.lower() != "none" else 0
            ),

            "Internship": (
                15 if internship == "Yes" else 0
            ),

            "Industrial_Attachment": (
                15 if industrial_attachment == "Yes" else 0
            ),

            "Communication": round(
                (communication / 10) * 15, 2
            ),

            "Leadership": round(
                (leadership / 10) * 15, 2
            ),
        }

        readiness_score = round(
            sum(score_breakdown.values())
        )

        # 6. Determine readiness classification.

        if readiness_score >= 80:
            readiness_status = "Ready"

        elif readiness_score >= 60:
            readiness_status = "Almost Ready"

        else:
            readiness_status = "Needs Improvement"

        # 7. Generate recommendations.

        recommendations = []

        if cv_quality < 70:
            recommendations.append(
                "Improve your CV structure, content and presentation."
            )

        if certification.lower() == "none":
            recommendations.append(
                "Consider pursuing a relevant professional or "
                "industry-recognised certification."
            )

        if internship == "No":
            recommendations.append(
                "Seek internship opportunities to gain practical "
                "work experience."
            )

        if industrial_attachment == "No":
            recommendations.append(
                "Seek an industrial attachment opportunity to gain "
                "workplace exposure."
            )

        if communication < 7:
            recommendations.append(
                "Develop your communication skills through "
                "presentations, teamwork and professional writing."
            )

        if leadership < 7:
            recommendations.append(
                "Build leadership experience through projects, "
                "student organisations and team responsibilities."
            )

        if not recommendations:
            recommendations.append(
                "Maintain your current progress and continue "
                "developing your professional experience."
            )

        # 8. Prepare assessment data.

        input_data = {
            "CV_Quality": cv_quality,
            "Certification": certification,
            "Internship": internship,
            "Industrial_Attachment": industrial_attachment,
            "Communication": communication,
            "Leadership": leadership,
        }

        result_data = {
            "readiness_score": readiness_score,
            "readiness_status": readiness_status,
            "score_breakdown": score_breakdown,
            "recommendations": recommendations,
        }

        # 9. Save assessment against authenticated user and CV.

        save_assessment_history(
            user=request.user,
            assessment_type=(
                AssessmentHistory.AssessmentType.CAREER_READINESS
            ),
            input_data=input_data,
            result_data=result_data,
            cv_analysis=latest_cv,
        )

        return Response(
            result_data,
            status=status.HTTP_200_OK,
        )

    except (ValueError, TypeError) as error:
        return error_response(
            f"Invalid input: {error}"
        )


# ============================================================
# 6. ASSESSMENT HISTORY
# ============================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_assessment_history(request):
    """
    Retrieve assessment history belonging only to
    the currently authenticated user.
    """

    history_records = (
        AssessmentHistory.objects
        .filter(user=request.user)
        .select_related("cv_analysis")
        .order_by("-created_at")
    )

    history = []

    for record in history_records:
        history.append({
            "id": record.id,
            "assessment_type": record.assessment_type,
            "input_data": record.input_data,
            "result_data": record.result_data,
            "created_at": record.created_at.isoformat(),
        })

    return Response(
        {"count": len(history), "results": history},
        status=status.HTTP_200_OK,
    )

