import { initialEvents } from "./calendarEvents.js";
import { initialTasks } from "./initialTasks.js";

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const databaseRoot = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;

export const cloudConfigMissing = !projectId || !apiKey;

const request = async (url, options = {}) => {
    const response = await fetch(url, options);
    if (!response.ok) {
        let detail = "";
        try {
            const body = await response.json();
            detail = body.error?.message ? ` ${body.error.message}` : "";
        } catch {
            // Keep the HTTP status when the service returns no JSON.
        }
        throw new Error(`Google Cloud request failed (${response.status}).${detail}`);
    }
    return response.status === 204 ? null : response.json();
};

export const exchangeGoogleCredential = async (credential) => {
    if (cloudConfigMissing) {
        throw new Error("Add VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY to the app's .env file first.");
    }

    const body = new URLSearchParams({
        postBody: `id_token=${credential}&providerId=google.com`,
        requestUri: window.location.origin,
        returnSecureToken: "true",
        returnIdpCredential: "true",
    });

    return request(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
    });
};

const defaultData = () => ({ events: initialEvents, tasks: initialTasks });

const firestoreFields = (data) => Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, { stringValue: JSON.stringify(value) }]),
);

const parseDocument = (document) => {
    try {
        const fields = document?.fields ?? {};
        const parseField = (name, fallback) => {
            try {
                return JSON.parse(fields[name]?.stringValue ?? "null") ?? fallback;
            } catch {
                return fallback;
            }
        };
        const events = parseField("events", initialEvents);
        const tasks = parseField("tasks", initialTasks);
        return {
            events: Array.isArray(events) ? events.map((event) => ({
                ...event,
                start: event.start ? new Date(event.start) : event.start,
                end: event.end ? new Date(event.end) : event.end,
            })) : initialEvents,
            tasks: Array.isArray(tasks) ? tasks : initialTasks,
        };
    } catch {
        return defaultData();
    }
};

export const loadPlannerData = async (firebaseIdToken, uid) => {
    const url = `${databaseRoot}/users/${encodeURIComponent(uid)}?key=${apiKey}`;
    try {
        return parseDocument(await request(url, {
            headers: { Authorization: `Bearer ${firebaseIdToken}` },
        }));
    } catch (error) {
        if (error.message.includes("(404)")) return defaultData();
        throw error;
    }
};

export const savePlannerData = (firebaseIdToken, uid, data) => {
    const fieldPaths = Object.keys(data).map((key) => `updateMask.fieldPaths=${encodeURIComponent(key)}`).join("&");
    const url = `${databaseRoot}/users/${encodeURIComponent(uid)}?key=${apiKey}&${fieldPaths}`;
    return request(url, {
        method: "PATCH",
        headers: {
            Authorization: `Bearer ${firebaseIdToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: firestoreFields(data) }),
    });
};
