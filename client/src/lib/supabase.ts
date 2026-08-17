import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAgW9k3SA2JBNoP-22r1saBIrSJjppnCQ4",
    authDomain: "real-time-bus-tracking-s-3aef7.firebaseapp.com",
    databaseURL: "https://real-time-bus-tracking-s-3aef7-default-rtdb.firebaseio.com",
    projectId: "real-time-bus-tracking-s-3aef7",
    storageBucket: "real-time-bus-tracking-s-3aef7.firebasestorage.app",
    messagingSenderId: "268241080939",
    appId: "1:268241080939:web:4c8390cae85b285d4b172e",
    measurementId: "G-VSTVZ478RD"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);

// Connect to emulators in development (optional)
if (import.meta.env.DEV) {
  // Uncomment these lines if you want to use Firebase emulators for development
  // connectFirestoreEmulator(db, 'localhost', 8080);
  // connectAuthEmulator(auth, 'http://localhost:9099');
}

export default app;
