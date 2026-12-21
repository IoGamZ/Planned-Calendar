import { GoogleSignIn } from "../src/pages/Authentication.jsx";

//front screen for google O auth 2.0 login
export const LoginPage = ({ onAuthenticated }) => (
    <main className="auth-main auth-main--login">
        <section className="auth-card auth-card--compact">
            <p className="auth-label">
                Planned Calendar
            </p>
            <h1 className="auth-title">Welcome to your Planned Calendar!</h1>
            <p className="auth-copy">
                Sign in with Google to access your calendar workspace.
            </p>
            <GoogleSignIn onAuthenticated={onAuthenticated} />
        </section>
    </main>
);
