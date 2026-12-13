// lib/firebase/account.ts
import {
  deleteUser,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  User as FirebaseUser,
} from "firebase/auth";
import {
  deleteDocument,
  queryDocuments,
  COLLECTIONS,
} from "@/lib/firebase/firestore";

/**
 * Permanently deletes all Firestore data belonging to a user, clears local caches,
 * and deletes their Firebase Authentication account.
 */
export async function deleteUserAccountAndData(
  user: FirebaseUser,
): Promise<void> {
  const uid = user.uid;

  // 1. Delete all user-owned collections in Firestore
  const userCollections = [
    COLLECTIONS.TRACKERS,
    COLLECTIONS.ENTRIES,
    COLLECTIONS.PUSH_SUBSCRIPTIONS,
    "cycleLogs",
  ];

  for (const col of userCollections) {
    const docs = await queryDocuments<{ id: string }>(col, [
      { field: "userId", operator: "==", value: uid },
    ]).catch(() => []);
    await Promise.all(
      docs.map((d) => deleteDocument(col, d.id).catch(() => {})),
    );
  }

  // Delete single-doc user profiles
  await Promise.all([
    deleteDocument(COLLECTIONS.USERS, uid).catch(() => {}),
    deleteDocument("cycleProfiles", uid).catch(() => {}),
  ]);

  // 2. Clear local browser storage for this user
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(`markly-user-prefs-v2:${uid}`);
      window.localStorage.removeItem("markly-user-prefs-v2");
      window.localStorage.removeItem("markly-user-prefs-v1");
    } catch {
      // ignore storage errors
    }
  }

  // 3. Delete Firebase Auth account (re-authenticating with Google if needed)
  try {
    await deleteUser(user);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: string }).code)
        : "";
    if (code === "auth/requires-recent-login") {
      const provider = new GoogleAuthProvider();
      await reauthenticateWithPopup(user, provider);
      await deleteUser(user);
    } else {
      throw err;
    }
  }
}
