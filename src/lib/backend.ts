/**
 * Lazy Firebase loader. The app works fully offline without a backend: Firebase is only loaded (and only bundled
 * as a separate chunk) when the VITE_FIREBASE_* values are present and the learner opens the Classroom.
 */
const env = import.meta.env;
export const backendConfigured = () => !!(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_APP_ID);

let cached: Promise<{
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
  fns: import('firebase/functions').Functions;
}> | null = null;

export function firebase() {
  cached ??= (async () => {
    const [{ initializeApp }, a, f, fn] = await Promise.all([
      import('firebase/app'), import('firebase/auth'), import('firebase/firestore'), import('firebase/functions'),
    ]);
    const app = initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });
    const auth = a.getAuth(app);
    const db = f.getFirestore(app);
    const fns = fn.getFunctions(app, (env.VITE_FUNCTIONS_REGION as string | undefined) || 'asia-northeast3');
    if (env.VITE_USE_EMULATORS === '1') {
      const host = window.location.hostname || '127.0.0.1';
      a.connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
      f.connectFirestoreEmulator(db, host, 8080);
      fn.connectFunctionsEmulator(fns, host, 5001);
    }
    return { auth, db, fns };
  })();
  return cached;
}
