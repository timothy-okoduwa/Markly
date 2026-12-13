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

// Configure persistence once on module init (NEVER await this inside a click handler before signInWithPopup)
if (typeof window !== "undefined") {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}

const createGoogleProvider = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: "select_account",
  });
  provider.addScope("profile");
  provider.addScope("email");
  return provider;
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
 * Calls signInWithPopup SYNCHRONOUSLY within the user's tap gesture (no preceding awaits!)
 * so iOS Safari PWAs, Android PWAs, and desktop browsers immediately open the Google account chooser.
 * Automatically falls back to signInWithRedirect only if popups are blocked or unsupported.
 */
export const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
  const provider = createGoogleProvider();

  try {
    const result = await signInWithPopup(auth, provider);
    await handleUserDocument(result.user);
    return result.user;
  } catch (popupError) {
    const code =
      popupError && typeof popupError === "object" && "code" in popupError
        ? (popupError as AuthError).code
        : "";

    // User intentionally closed the popup — return gracefully without error
    if (
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request"
    ) {
      return null;
    }

    // Popup blocked or unsupported in this environment — fall back to redirect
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
