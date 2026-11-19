import { GoogleSignIn } from "../src/pages/Authentication.jsx";

//front screen
export const LoginPage = ({ onAuthenticated }) => (
    <main className="auth-main auth-main--login">
        <section className="auth-card auth-card--compact">
            <p className="auth-label">
                My Calendar
            </p>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-copy">
                Sign in with Google to access your calendar workspace.
            </p>
            <GoogleSignIn onAuthenticated={onAuthenticated} />
        </section>
    </main>
);
