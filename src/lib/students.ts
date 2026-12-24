import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Phones are stored formatted ("+998 (90) 123-45-67"), so match the last 9 digits
 * with any separators between them, then verify on digits only.
 */
export async function findStudentsByPhone(phone: string) {
  const last9 = phone.replace(/\D/g, '').slice(-9);
  if (last9.length !== 9) return { students: [], error: null };

  const { data, error } = await supabaseAdmin
    .from('students')
    .select('*')
    .ilike('parent_phone', `%${last9.split('').join('%')}`)
    .order('created_at', { ascending: true })
    .limit(50);

  const students = (data || []).filter(
    (s) => String(s.parent_phone || '').replace(/\D/g, '').slice(-9) === last9
  );
  return { students, error };
}

export async function isBotLinked(studentId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from('parent_links')
    .select('id')
    .eq('student_id', studentId)
    .limit(1);
  return Boolean(data && data.length > 0);
}
