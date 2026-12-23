import type { AppState, SupabaseConfig } from '../types';

/**
 * MIHUOS Cloud Sync Architecture Adapter
 * -------------------------------------
 * MIHUOS uses reliable localStorage persistence by default.
 * When you configure a real Supabase project (URL, Anon Key, and the
 * `mihuos_state` table with RLS), this adapter provides the clean
 * boundary for bidirectional sync without changing UI components.
 *
 * Suggested SQL schema:
 *   create table if not exists public.mihuos_state (
 *     user_id uuid primary key references auth.users(id) on delete cascade,
 *     payload jsonb not null,
 *     updated_at timestamptz not null default now()
 *   );
 *
 * Note: Cloud synchronization is NOT active unless valid credentials
 * and `@supabase/supabase-js` authentication are configured.
 */

export interface SyncStatus {
  mode: 'local' | 'configured-unverified';
  message: string;
  configured: boolean;
}

export function getSupabaseSyncStatus(config: SupabaseConfig): SyncStatus {
  const validUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(config.url.trim());
  const validKey = config.anonKey.trim().length > 20;

  if (config.enabled && validUrl && validKey) {
    return {
      mode: 'configured-unverified',
      configured: true,
      message:
        'Supabase credentials stored locally. Install @supabase/supabase-js and configure auth + RLS table `mihuos_state` to enable live cloud sync.',
    };
  }

  return {
    mode: 'local',
    configured: false,
    message:
      'Local Persistence Active — all data is safely stored inside this browser. Export backups regularly in JSON format.',
  };
}

export async function pushStateToCloud(
  _state: AppState,
  _config: SupabaseConfig
): Promise<{ ok: boolean; error: string }> {
  return {
    ok: false,
    error:
      'Cloud sync is not connected in this build. Please configure Supabase authentication and `@supabase/supabase-js` first.',
  };
}

export async function pullStateFromCloud(
  _config: SupabaseConfig
): Promise<{ ok: boolean; state?: AppState; error: string }> {
  return {
    ok: false,
    error:
      'Cloud sync is not connected in this build. Please configure Supabase authentication and `@supabase/supabase-js` first.',
  };
}
