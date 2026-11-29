import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ExamTrack, PracticeQuestion, UserProfile } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const PROFILES_TABLE = 'msu_profiles';

export async function fetchCloudProfile(
  userId: string
): Promise<UserProfile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from(PROFILES_TABLE)
    .select('profile')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data?.profile) {
    return null;
  }
  return data.profile as UserProfile;
}

export async function upsertCloudProfile(profile: UserProfile): Promise<void> {
  if (!supabase || profile.isDemo) return;
  const sanitizedProfile: UserProfile = {
    ...profile,
    passwordHash: '',
  };
  await supabase.from(PROFILES_TABLE).upsert(
    {
      id: profile.id,
      email: profile.email.toLowerCase(),
      profile: sanitizedProfile,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
}

export async function deleteCloudProfile(userId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from(PROFILES_TABLE).delete().eq('id', userId);
}

export async function fetchCloudQuestions(
  track: ExamTrack,
  category: string,
  topicId: string | null,
  testNumber: number
): Promise<PracticeQuestion[] | null> {
  if (!supabase) return null;
  let query = supabase
    .from('questions')
    .select('id, subject, topic, difficulty, stem, figure_svg, options, correct_index, explanation')
    .eq('track', track)
    .eq('category', category)
    .eq('test_number', testNumber);

  if (topicId) {
    query = query.eq('topic_id', topicId);
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    return null;
  }

  return data.map((row) => ({
    id: String(row.id),
    subject: row.subject as PracticeQuestion['subject'],
    topic: String(row.topic),
    difficulty: (row.difficulty as PracticeQuestion['difficulty']) || 'Orta',
    stem: String(row.stem),
    figureSvg: typeof row.figure_svg === 'string' && row.figure_svg.trim().startsWith('<svg')
      ? row.figure_svg
      : undefined,
    options: row.options as [string, string, string, string, string],
    correctIndex: Number(row.correct_index),
    explanation: String(row.explanation),
  }));
}
