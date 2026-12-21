import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google"; //import google oauth
import { GoogleCloudAccess } from "../components/GoogleCloudAccess.jsx";
import { exchangeGoogleCredential } from "../data/firebaseCloud.js";

const decodeCredential = (credential) => { //recieve credentials(payload) similar to IGCSE payload theory:O
    try {
        const payload = credential.split(".")[1]; //seperate the payload into 3 chunk, header, payload and signature
        const base64 = payload.replace(/-/g, "+").replace(/_/g, "/"); //turn the token from - and _ (URL safe) into + and /
        const decoded = decodeURIComponent(
            window
            .atob(base64) //decodes the text (in base64) into bytes! (0000)
            .split("")
            .map((character) => `%${(`00${character.charCodeAt(0).toString(16)}`).slice(-2)}`)
            .join("") //three lines above makes those bytes into hexadecimal as a (percentage-encoded)
        );

        return JSON.parse(decoded); //turn JSON file from decoded, into objects like "event.title"
    } catch {
        return null;
    }//return null if fail so code doesnt breal
};

export function Authentication({ user, onComplete, onAuthenticated }) {
    const [loginError, setLoginError] = useState("");

    const handleLogin = (credentialResponse) => {
        const profile = decodeCredential(credentialResponse.credential);
        exchangeGoogleCredential(credentialResponse.credential)
            .then((session) => onAuthenticated?.({
                ...profile,
                firebaseSession: { uid: session.localId, idToken: session.idToken },
            }))
            .catch((error) => setLoginError(error.message));
    };//when successful login, call in decodeCredential and decode then sent to oAuthentication(profile) only if exsist (? is for it).

    //when user not sign in
    if (!user) {
        //output login page
        return (
            <main className="auth-main auth-main--centered">
                <section className="auth-card">
                    <p className="auth-label">
                        Planned Calendar
                    </p>
                    <h1 className="auth-title">Log in</h1>
                    <p className="auth-copy">
                        Sign in with Google to access your calendar.
                    </p>

                    <div className="auth-login">
                        <GoogleLogin
                            onSuccess={handleLogin}
                            onError={() => setLoginError("Google sign-in failed. Please try again.")}
                            useOneTap
                            //Oauth button design
                            theme="outline"
                            size="large"
                            shape="pill"
                            text="signin_with"
                            width="260"
                        />
                    </div>
                    {loginError && <p className="drive-error">{loginError}</p>}

                    <p className="auth-footer">
                        
                    </p> 
                </section>
            </main>
        );
    }

    //if user is sign in
    return (
        <main className="auth-main">
            <section className="container signed-in-section">
                <div className="signed-in-card">
                    {user.picture && (
                        //show their pfp (&&) means only if it exsist, user.email show email
                        <img className="profile-image" src={user.picture} alt="" />
                    )}
                    <div className="profile-details">
                        <p className="profile-label">Signed in as</p>
                        <span className="profile-email">{user.email}</span>
                    </div>
                </div>
                <GoogleCloudAccess firebaseSession={user.firebaseSession} onConnected={onComplete} /*When onConnected condition is complete, route user to CloudAccess*//>  
            </section>
        </main>
    );
}
