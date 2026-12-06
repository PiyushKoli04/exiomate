// Fill these values from your Firebase console to enable cloud sync.
// Leave the placeholders in place to run AlgoVerse in local demo mode.
export const firebaseConfig = {
    apiKey: "AIzaSyBCzJvUqQxcaWSlpqZgampDNUoRLWG2py4",
    authDomain: "exiomate.firebaseapp.com",
    projectId: "exiomate",
    storageBucket: "exiomate.firebasestorage.app",
    messagingSenderId: "223899997413",
    appId: "1:223899997413:web:153f7a1f6a617df6c5300c",
    measurementId: "G-DHMEME09DV"
  };
  
const PLACEHOLDERS = [/YOUR_/i, /your-project/i, /example\.com/i, /^$/];

export function isFirebaseConfigured() {
  const values = Object.values(firebaseConfig);
  if (values.some((value) => typeof value !== "string" || PLACEHOLDERS.some((pattern) => pattern.test(value)))) {
    return false;
  }
  return firebaseConfig.apiKey.length > 20 && firebaseConfig.projectId.length > 2;
}

export function isDemoForced() {
  try {
    return localStorage.getItem("algoverse:force-demo") === "yes";
  } catch {
    return false;
  }
}

export function isDemoMode() {
  return !isFirebaseConfigured() || isDemoForced();
}

export const FIREBASE_VERSION = "10.12.2";
