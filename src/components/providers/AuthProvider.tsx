"use client";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { auth, googleProvider, isFirebaseConfigured } from "@/lib/firebase/client";
import { ensureUserProfile, subscribeProfile, touchLastActive, updateUserProfile } from "@/lib/firestore";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  configError: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => void;
  patchProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          await touchLastActive(nextUser.uid);
        } catch (error) {
          console.error("[auth] could not initialize profile", error);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    return subscribeProfile(user.uid, setProfile);
  }, [user?.uid, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const signIn = useCallback(
    (email: string, password: string) =>
      signInWithEmailAndPassword(auth, email, password).then(() => undefined),
    []
  );

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(cred.user, { displayName: name });
    await ensureUserProfile({ ...cred.user, displayName: name } as FirebaseUser);
    setRefreshKey((k) => k + 1);
  }, []);

  const signInGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(cred.user);
    setRefreshKey((k) => k + 1);
  }, []);

  const signOut = useCallback(() => firebaseSignOut(auth), []);
  const resetPassword = useCallback(
    (email: string) => sendPasswordResetEmail(auth, email),
    []
  );
  const refreshProfile = useCallback(() => setRefreshKey((k) => k + 1), []);
  const patchProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      if (!user) return Promise.resolve();
      return updateUserProfile(user.uid, patch);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      configError: !isFirebaseConfigured,
      isAdmin: profile?.role === "admin",
      signIn,
      signUp,
      signInGoogle,
      signOut,
      resetPassword,
      refreshProfile,
      patchProfile,
    }),
    [user, profile, loading, signIn, signUp, signInGoogle, signOut, resetPassword, refreshProfile, patchProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
