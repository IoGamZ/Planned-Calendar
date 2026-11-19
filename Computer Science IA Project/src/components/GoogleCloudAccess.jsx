import { useState } from "react";
import { loadPlannerData } from "../data/firebaseCloud.js";

export const GoogleCloudAccess = ({ firebaseSession, onConnected }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const connectCloud = async () => {
        setIsLoading(true);
        setError("");
        try {
            const data = await loadPlannerData(firebaseSession.idToken, firebaseSession.uid);
            onConnected?.({ ...firebaseSession, ...data });
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <section className="drive-section">
            <div className="drive-header">
                <div>
                    <h2 className="drive-title">Google Cloud storage</h2>
                    <p className="drive-description">
                        Save your calendar events and tasks securely in Cloud Firestore.
                    </p>
                </div>
                <button type="button" onClick={connectCloud} disabled={isLoading} className="drive-button">
                    {isLoading ? "Loading…" : "Open cloud calendar"}
                </button>
            </div>
            {error && <p className="drive-error">{error}</p>}
            {!error && <p className="drive-status">No Google cloud access is requested.</p>}
        </section>
    );
};
