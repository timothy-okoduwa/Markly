// lib/firebase/auth.ts

import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  browserLocalPersistence,
  setPersistence,
  AuthError,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";

const createGoogleProvider = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: "select_account",
  });
  provider.addScope("profile");
  provider.addScope("email");
  return provider;
};

const isStandalonePWA = () => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true
  );
};

const isIOS = () => {
  if (typeof window === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

const isMobile = () => {
  if (typeof window === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  );
};

const handleUserDocument = async (user: FirebaseUser) => {
  try {
    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        userRef,
        {
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    console.error("Error handling user document:", error);
  }
};

/**
 * Bulletproof Google Sign-In for both installed PWAs (iOS & Android) and normal browsers:
 * - iOS & Standalone PWAs + Desktop: uses signInWithPopup first (stays cleanly inside the
 *   PWA shell and avoids iOS third-party redirect storage partitioning), with automatic
 *   fallback to signInWithRedirect if popups are blocked or unsupported.
 * - Android mobile browser (non-standalone): uses signInWithRedirect directly.
 */
export const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
  await setPersistence(auth, browserLocalPersistence);
  const provider = createGoogleProvider();

  const useRedirectFirst = isMobile() && !isIOS() && !isStandalonePWA();

  if (useRedirectFirst) {
    await signInWithRedirect(auth, provider);
    return null;
  }

  try {
    const result = await signInWithPopup(auth, provider);
    await handleUserDocument(result.user);
    return result.user;
  } catch (popupError) {
    const code =
      popupError && typeof popupError === "object" && "code" in popupError
        ? (popupError as AuthError).code
        : "";

    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }

    throw popupError;
  }
};

// Always check redirect result on app boot so redirect sign-ins complete cleanly on any browser/PWA
export const checkRedirectResult = async (): Promise<FirebaseUser | null> => {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      await handleUserDocument(result.user);
      return result.user;
    }
    return null;
  } catch (error) {
    console.error("Redirect sign-in check error:", error);
    return null;
  }
};

export const signOut = async (): Promise<void> => {
  await firebaseSignOut(auth);
};

export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};

export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
