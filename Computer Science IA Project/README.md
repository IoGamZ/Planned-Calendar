# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# Planned Calendar

## Google Cloud / Firebase setup

This app uses Cloud Firestore for calendar events and tasks. Google Drive is not used.

1. Create or select a Google Cloud project, then open the Firebase console and add a Web app to that project.
2. In Firebase Console → Authentication → Sign-in method, enable Google.
3. In Firebase Console → Build → Firestore Database, create a database in Native mode.
4. In Google Cloud Console → APIs & Services → Library, enable **Cloud Firestore API** and **Identity Toolkit API**.
5. In Google Cloud Console → APIs & Services → OAuth consent screen, set the app name, support email, and developer contact email. Request only the basic identity scopes: `openid`, `email`, and `profile`. Do not add a Drive scope.
6. In Google Cloud Console → APIs & Services → Credentials, configure the Web OAuth client’s authorized JavaScript origins, including `http://localhost:5173` and the deployed site origin.
7. Copy `.env.example` to `.env` and fill in the OAuth Web Client ID, Firebase Web API key, and Firebase project ID.
8. Publish `firestore.rules` from the Firebase console or with the Firebase CLI. The rules restrict each user to their own document.

The Firebase Web API key is intended to be included in a browser app; access is protected by Firebase Authentication and Firestore Security Rules. Never put a service-account private key in this project.
