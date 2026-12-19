import { useEffect, useState, useCallback } from 'react';
import {
  loadUserProfile,
  updateUserProfile,
  subscribeToProfile,
} from '../services/profileService';

export function useProfile(userId = null) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () =&gt; {
    try {
      setLoading(true);
      setError(null);
      const data = await loadUserProfile(userId);
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() =&gt; {
    let cleanup = () =&gt; {};
    refresh().then(() =&gt; {
      // Subscribe once profile.id or explicit userId is known
    });
    return () =&gt; cleanup();
  }, [refresh]);

  useEffect(() =&gt; {
    const activeId = userId || profile?.id;
    if (!activeId) return;

    const unsubscribe = subscribeToProfile(activeId, (updatedRow) =&gt; {
      setProfile(updatedRow);
    });

    return unsubscribe;
  }, [userId, profile?.id]);

  const saveProfile = useCallback(
    async (updates) =&gt; {
      const activeId = userId || profile?.id;
      if (!activeId) throw new Error('No active user profile ID');
      const updated = await updateUserProfile(activeId, updates);
      setProfile(updated);
      return updated;
    },
    [userId, profile?.id]
  );

  return { profile, loading, error, refresh, saveProfile };
}
