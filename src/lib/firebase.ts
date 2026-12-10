/** Configuración de Firebase leída de variables de entorno de Vite (`.env.local`). */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';

// Los emuladores no validan la clave, pero el SDK de Auth exige que haya una.
if (useEmulators) {
  firebaseConfig.apiKey ||= 'demo-api-key';
  firebaseConfig.authDomain ||= `${firebaseConfig.projectId}.firebaseapp.com`;
}

export function isFirebaseConfigured() {
  if (import.meta.env.VITE_DATA_MODE === 'demo') return false;
  // Con emuladores basta con un projectId: no hace falta un proyecto real.
  if (useEmulators) return Boolean(firebaseConfig.projectId);
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}
