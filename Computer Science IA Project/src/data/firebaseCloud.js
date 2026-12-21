import { initialEvents } from "./calendarEvents.js";
import { initialTasks } from "./initialTasks.js";

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
const databaseRoot = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
const storageRoot = storageBucket ? `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o` : "";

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

const storagePath = (uid, collection, id) => `users/${uid}/${collection}/${id}.json`;

const uploadJsonFile = (firebaseIdToken, path, value) => request(
    `${storageRoot}?uploadType=media&name=${encodeURIComponent(path)}`,
    {
        method: "POST",
        headers: {
            Authorization: `Bearer ${firebaseIdToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(value),
    },
);

const listJsonFiles = async (firebaseIdToken, uid, collection) => {
    const prefix = `users/${uid}/${collection}/`;
    const result = await request(`${storageRoot}?prefix=${encodeURIComponent(prefix)}`, {
        headers: { Authorization: `Bearer ${firebaseIdToken}` },
    });
    return (result.items ?? []).map((item) => item.name).filter((name) => name.endsWith(".json"));
};

const downloadJsonFile = (firebaseIdToken, path) => request(
    `${storageRoot}/${encodeURIComponent(path)}?alt=media`,
    { headers: { Authorization: `Bearer ${firebaseIdToken}` } },
);

const loadJsonFiles = async (firebaseIdToken, uid, collection) => {
    const paths = await listJsonFiles(firebaseIdToken, uid, collection);
    return Promise.all(paths.map((path) => downloadJsonFile(firebaseIdToken, path)));
};

const loadPlannerFiles = async (firebaseIdToken, uid) => {
    if (!storageRoot) return null;
    const [events, tasks] = await Promise.all([
        loadJsonFiles(firebaseIdToken, uid, "events"),
        loadJsonFiles(firebaseIdToken, uid, "tasks"),
    ]);

    if (!events.length && !tasks.length) return null;
    return { events, tasks };
};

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
    let documentData = defaultData();
    let hasDocument = false;
    try {
        documentData = parseDocument(await request(url, {
            headers: { Authorization: `Bearer ${firebaseIdToken}` },
        }));
        hasDocument = true;
    } catch (error) {
        if (!error.message.includes("(404)")) throw error;
    }

    try {
        const fileData = await loadPlannerFiles(firebaseIdToken, uid);
        if (fileData && !hasDocument) {
            return {
                events: fileData.events.map((event) => ({
                    ...event,
                    start: event.start ? new Date(event.start) : event.start,
                    end: event.end ? new Date(event.end) : event.end,
                })),
                tasks: fileData.tasks,
            };
        }
    } catch (storageError) {
        console.warn("Cloud Storage files could not be loaded; using the planner document instead.", storageError);
    }

    return documentData;
};

export const savePlannerData = (firebaseIdToken, uid, data) => {
    const fieldPaths = Object.keys(data).map((key) => `updateMask.fieldPaths=${encodeURIComponent(key)}`).join("&");
    const url = `${databaseRoot}/users/${encodeURIComponent(uid)}?key=${apiKey}&${fieldPaths}`;
    const documentSave = request(url, {
        method: "PATCH",
        headers: {
            Authorization: `Bearer ${firebaseIdToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: firestoreFields(data) }),
    });

    const fileSaves = storageRoot
        ? Object.entries(data).flatMap(([collection, records]) =>
            (Array.isArray(records) ? records : []).map((record) => {
                const id = record.id || crypto.randomUUID();
                return uploadJsonFile(firebaseIdToken, storagePath(uid, collection, id), record);
            }),
        )
        : [];

    return documentSave.then((result) => Promise.allSettled(fileSaves).then((fileResults) => {
        if (fileResults.some(({ status }) => status === "rejected")) {
            console.warn("The planner document was saved, but one or more JSON backup files could not be uploaded.");
        }
        return result;
    }));
};
