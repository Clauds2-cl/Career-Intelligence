
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Credential storage. expo-secure-store has no web implementation,
 * so the web build falls back to localStorage.
 */
const credentialStore = {
    async get(key: string): Promise<string | null> {
        if (Platform.OS === "web") {
            return globalThis.localStorage?.getItem(key) ?? null;
        }
        return SecureStore.getItemAsync(key);
    },
    async set(key: string, value: string): Promise<void> {
        if (Platform.OS === "web") {
            globalThis.localStorage?.setItem(key, value);
            return;
        }
        await SecureStore.setItemAsync(key, value);
    },
    async remove(key: string): Promise<void> {
        if (Platform.OS === "web") {
            globalThis.localStorage?.removeItem(key);
            return;
        }
        await SecureStore.deleteItemAsync(key);
    },
};

const API_PORT = 8001;

/**
 * Resolve the Django backend address.
 *
 * 1. EXPO_PUBLIC_API_URL (set in mobile-app/.env) always wins.
 * 2. Otherwise use the same computer that is serving the Expo bundle,
 *    so the phone keeps working when the PC's Wi-Fi IP address changes.
 *
 * The backend must be started with: python manage.py runserver 0.0.0.0:8001
 */
function resolveApiBaseUrl(): string {
    const configured = process.env.EXPO_PUBLIC_API_URL?.trim();

    if (configured) {
        return configured.replace(/\/+$/, "");
    }

    const hostUri =
        Constants.expoConfig?.hostUri ??
        (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } })
            .expoGoConfig?.debuggerHost;

    const host = hostUri?.split(":")[0];

    // Tunnel hosts (*.exp.direct) cannot reach the local backend.
    if (host && !host.endsWith(".exp.direct")) {
        return `http://${host}:${API_PORT}`;
    }

    return `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_KEY = "student_auth_token";
const USER_ID_KEY = "student_user_id";

export interface RegistrationData {
    full_name: string;
    username: string;
    email?: string;
    password: string;
    confirm_password: string;
}

export interface LoginData {
    identifier: string;
    password: string;
}

export interface AuthResponse {
    message: string;
    token: string;
    user: {
        id: number;
        username: string;
        email: string;
        full_name: string;
    };
}

export interface StudentProfile {
    full_name: string;
    email: string;
    age: number | null;
    gender: string;
    journey: string | null;
    qualification: string;
    course: string;
    year_of_study: string;
    kcse_grade: string;
    academic_information: Record<string, unknown>;
    interests: string[];
    skills: string[];
    personality_results: Record<string, unknown>;
    career_goals: string[];
    hobbies: string[];
    created_at?: string;
    updated_at?: string;
}

export interface AssessmentHistoryItem {
    id: number;
    assessment_type: string;
    input_data: Record<string, unknown>;
    result_data: Record<string, unknown>;
    cv_analysis: {
        id: string;
        filename: string;
        file_type: string;
        status: string;
    } | null;
    created_at: string;
}

export interface AssessmentHistoryResponse {
    count: number;
    results: AssessmentHistoryItem[];
}

export interface LatestCVResponse {
    cv: {
        id: string;
        filename: string;
        file_type: string;
        status: string;
        extracted_data: Record<string, unknown>;
        analysis_results: Record<string, unknown>;
    } | null;
    skill_gap_assessment: Record<string, unknown> | null;
}

/**
 * Central API request handler.
 */
async function request<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string,
): Promise<T> {
    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {
        Accept: "application/json",
        ...(isFormData
            ? {}
            : { "Content-Type": "application/json" }),
        ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
        headers.Authorization = `Token ${token}`;
    }

    const url = `${API_BASE_URL}${endpoint}`;

    console.log("================================");
    console.log("API REQUEST:", options.method || "GET");
    console.log("API URL:", url);

    let response: Response;

    try {
        response = await fetch(url, {
            ...options,
            headers,
        });
    } catch (error) {
        console.error("API NETWORK ERROR:", error);

        throw new Error(
            "Unable to connect to the server. Check your network and confirm Django is running."
        );
    }

    const responseText = await response.text();
    const contentType = response.headers.get("content-type") || "";

    console.log("API STATUS:", response.status);
    console.log("API CONTENT TYPE:", contentType);
    console.log("API RESPONSE:", responseText);

    let data: any = {};

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            console.error(
                "SERVER RETURNED NON-JSON RESPONSE:",
                responseText.substring(0, 1000)
            );

            if (!response.ok) {
                throw new Error(
                    `Server returned HTTP ${response.status}. Check the Django terminal for details.`
                );
            }

            throw new Error(
                "The server returned an unexpected HTML or text response instead of JSON."
            );
        }
    }

    if (!response.ok) {
        const message =
            data.error ||
            data.detail ||
            data.message ||
            Object.entries(data)
                .map(([key, value]) => {
                    const errorMessage = Array.isArray(value)
                        ? value.join(", ")
                        : String(value);

                    return `${key}: ${errorMessage}`;
                })
                .join("\n") ||
            `Request failed with status ${response.status}`;

        throw new Error(String(message));
    }

    return data as T;
}

/**
 * Save authentication details securely.
 */
async function saveAuthentication(
    result: AuthResponse,
): Promise<void> {
    await credentialStore.set(
        TOKEN_KEY,
        result.token,
    );

    await credentialStore.set(
        USER_ID_KEY,
        String(result.user.id),
    );
}

/**
 * Register a student.
 */
export async function registerStudent(
    details: RegistrationData,
): Promise<AuthResponse> {
    const result = await request<AuthResponse>(
        "/api/auth/register/",
        {
            method: "POST",
            body: JSON.stringify(details),
        },
    );

    await saveAuthentication(result);

    return result;
}

/**
 * Authenticate a student.
 */
export async function loginStudent(
    credentials: LoginData,
): Promise<AuthResponse> {
    console.log("LOGIN ATTEMPT:", credentials.identifier);

    const result = await request<AuthResponse>(
        "/api/auth/login/",
        {
            method: "POST",
            body: JSON.stringify(credentials),
        },
    );

    await saveAuthentication(result);

    console.log("LOGIN SUCCESSFUL");

    return result;
}

/**
 * Retrieve stored authentication token.
 */
export async function getStoredToken(): Promise<string | null> {
    return credentialStore.get(TOKEN_KEY);
}

/**
 * Retrieve stored student ID.
 */
export async function getStoredUserId(): Promise<string | null> {
    return credentialStore.get(USER_ID_KEY);
}

/**
 * Retrieve student profile.
 */
export async function getStudentProfile(
    token: string,
): Promise<StudentProfile> {
    return request<StudentProfile>(
        "/api/auth/profile/",
        {
            method: "GET",
        },
        token,
    );
}

/**
 * Update student profile.
 */
export async function updateStudentProfile(
    token: string,
    profile: Partial<StudentProfile>,
): Promise<StudentProfile> {
    return request<StudentProfile>(
        "/api/auth/profile/",
        {
            method: "PATCH",
            body: JSON.stringify(profile),
        },
        token,
    );
}

/**
 * Retrieve assessment history.
 */
export async function getAssessmentHistory(
    token?: string,
): Promise<AssessmentHistoryResponse> {
    const authToken = token || await getStoredToken();

    if (!authToken) {
        throw new Error(
            "You are not authenticated. Please log in again."
        );
    }

    return request<AssessmentHistoryResponse>(
        "/api/recommendations/history/",
        {
            method: "GET",
        },
        authToken,
    );
}

/**
 * Retrieve the latest CV.
 */
export async function getLatestCV(
    token?: string,
): Promise<LatestCVResponse> {
    const authToken = token || await getStoredToken();

    if (!authToken) {
        throw new Error(
            "You are not authenticated. Please log in again."
        );
    }

    return request<LatestCVResponse>(
        "/api/cv/latest/",
        {
            method: "GET",
        },
        authToken,
    );
}

/**
 * Log out the student and clear stored credentials.
 */
export async function logoutStudent(): Promise<void> {
    const token = await getStoredToken();

    try {
        if (token) {
            await request<{ message: string }>(
                "/api/auth/logout/",
                {
                    method: "POST",
                },
                token,
            );
        }
    } finally {
        await credentialStore.remove(TOKEN_KEY);
        await credentialStore.remove(USER_ID_KEY);
    }
}

// Official TVETA programme data.
export interface ProgrammeInstitution {
    institution_name?: string;
    name?: string;
    registration_number?: string;
    category?: string;
    type?: string;
    county?: string;
    licence_expiry?: string;
    detail_url?: string;
    source?: string;
    [key: string]: unknown;
}

export interface AdmissionsProgramme {
    course_code: string;
    course_name: string;
    qualification_level: string;
    examining_body: string;
    institution_count: number;
    institutions: ProgrammeInstitution[];
    source_url: string;
    source_name: string;
    verified_at: string;
    admission_requirements: Record<string, unknown>;
    requirements_status: string;
    eligibility_status: string;
    sector?: string;
}

export interface AdmissionsProgrammeResponse {
    count: number;
    page: number;
    page_size: number;
    source: string;
    results: AdmissionsProgramme[];
}

export async function getProgrammes(
    search = "",
    page = 1,
    pageSize = 50,
): Promise<AdmissionsProgrammeResponse> {
    const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
    });

    if (search.trim()) {
        params.set("search", search.trim());
    }

    return request<AdmissionsProgrammeResponse>(
        `/api/admissions/programmes/?${params.toString()}`,
    );
}

// Backward-compatible aliases for existing TVET-specific screens.
export type TVETInstitution = ProgrammeInstitution;
export type TVETProgramme = AdmissionsProgramme;
export type TVETProgrammeResponse = AdmissionsProgrammeResponse;
export const getTVETProgrammes = getProgrammes;
