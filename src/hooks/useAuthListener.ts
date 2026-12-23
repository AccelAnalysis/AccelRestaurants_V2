import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../lib/firebase';
import { useAuthStore } from '../store/useAuthStore';
import type { Organization, UserProfile } from '../types/schema';

export const useAuthListener = () => {
  const { setUser, setOrganization, setUserProfile, setLoading, setAuthError, authRetryTick } = useAuthStore();

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      // If we are impersonating, do not let the auth listener overwrite the impersonated state
      // unless the user logs out (user becomes null)
      if (useAuthStore.getState().isImpersonating && user) {
        return;
      }

      if (user) {
        setLoading(true);
        setAuthError(null);
        setUser(user);

        if (user.isAnonymous) {
          setUserProfile(null);
          setOrganization(null);
          setLoading(false);
          return;
        }

        try {
          const userRef = doc(db, 'users', user.uid);
          let userSnap = await getDoc(userRef);
          let retries = 0;

          while (!userSnap.exists() && retries < 3) {
            retries++;
            await new Promise(res => setTimeout(res, 1000));
            if (!active) return;
            userSnap = await getDoc(userRef);
          }

          // Fallback: if the Auth onCreate trigger cold-started slowly, call idempotent provisioning
          if (!userSnap.exists()) {
            try {
              const ensureProvisioned = httpsCallable(functions, 'ensureUserProvisioned');
              await ensureProvisioned();
              if (!active) return;
              userSnap = await getDoc(userRef);
            } catch (provisionErr) {
              console.warn('Auth listener: ensureUserProvisioned fallback failed:', provisionErr);
            }
          }

          if (!userSnap.exists()) {
            throw new Error('We could not finish setting up your account profile. Please retry or sign in again.');
          }

          const profileData = userSnap.data() as UserProfile;
          if (!active) return;
          setUserProfile(profileData);

          // Best-effort update of last login timestamp
          setDoc(userRef, {
            lastLoginAt: serverTimestamp()
          }, { merge: true }).catch((err) => {
            console.warn('Auth listener: Could not update lastLoginAt:', err);
          });

          if (profileData.orgId) {
            const orgRef = doc(db, 'organizations', profileData.orgId);
            const orgDoc = await getDoc(orgRef);
            if (!active) return;
            if (orgDoc.exists()) {
              const resolvedOrg = { id: orgDoc.id, ...(orgDoc.data() as Omit<Organization, 'id'>) };
              setOrganization(resolvedOrg);
            } else {
              console.error(`Auth listener: Organization with ID ${profileData.orgId} not found!`);
              setOrganization(null);
            }
          } else {
            setOrganization(null);
          }
        } catch (err) {
          console.error('Auth initialization failed:', err);
          if (active) {
            setUserProfile(null);
            setOrganization(null);
            setAuthError(err instanceof Error ? err.message : 'Unable to load your account profile.');
          }
        }
      } else {
        setUser(null);
        setOrganization(null);
        setUserProfile(null);
        setAuthError(null);
      }

      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [setUser, setOrganization, setUserProfile, setLoading, setAuthError, authRetryTick]);
};
