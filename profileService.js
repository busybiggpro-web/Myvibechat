import { supabase } from '../lib/supabaseClient';

/**
 * Fetches the current authenticated user's profile from Supabase,
 * or fetches a specific user's profile when userId is provided.
 */
export async function loadUserProfile(userId = null) {
  let targetUserId = userId;

  if (!targetUserId) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) return null;
    targetUserId = user.id;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, bio, status, updated_at')
    .eq('id', targetUserId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Updates fields on the active user's profile and returns the updated row.
 */
export async function updateUserProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Subscribes to realtime profile changes for a given user ID.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToProfile(userId, onProfileChange) {
  const channel = supabase
    .channel(`public:profiles:id=eq.${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${userId}`,
      },
      (payload) => {
        if (payload.new) {
          onProfileChange(payload.new);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
