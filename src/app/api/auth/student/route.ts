import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

/**
 * Phones are stored formatted ("+998 (90) 123-45-67"), so match the last 9 digits
 * with any separators between them, then verify on digits only.
 */
async function findStudentsByPhone(phone: string) {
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');
    const phone = searchParams.get('phone');

    if (!studentId && !phone) {
      return NextResponse.json({ error: 'studentId yoki phone talab qilinadi' }, { status: 400 });
    }

    const { students, error } = studentId
      ? await supabaseAdmin
          .from('students')
          .select('*')
          .eq('id', studentId)
          .limit(1)
          .then(({ data, error }) => ({ students: data, error }))
      : await findStudentsByPhone(phone || '');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!students || students.length === 0) {
      return NextResponse.json({ student: null }, { status: 200 });
    }

    // Several children can share one parent phone: let the user pick
    if (students.length > 1) {
      return NextResponse.json({
        student: null,
        choices: students.map((s) => ({ id: s.id, name: s.name, grade: s.grade })),
      });
    }

    const student = students[0];

    // Check if telegram bot is linked
    const { data: parentLinks } = await supabaseAdmin
      .from('parent_links')
      .select('telegram_chat_id')
      .eq('student_id', student.id)
      .limit(1);

    const isBotLinked = Boolean(parentLinks && parentLinks.length > 0);

    return NextResponse.json({
      student: {
        ...student,
        isBotLinked,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server xatoligi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, grade, region, school, parentName, parentPhone } = body;

    if (!name || !parentPhone) {
      return NextResponse.json(
        { error: "O'quvchi ismi va ota-ona telefon raqami talab qilinadi" },
        { status: 400 }
      );
    }

    const cleanPhone = parentPhone.trim();
    const cleanName = name.trim();
    const studentGrade = Math.min(4, Math.max(1, parseInt(grade, 10) || 1));

    // Check if student with this phone and name already exists
    const { students: existingStudents, error: lookupError } = await findStudentsByPhone(cleanPhone);
    if (lookupError) {
      return NextResponse.json({ error: lookupError.message }, { status: 500 });
    }

    const matchedStudent = existingStudents.find(
      (s) => s.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (matchedStudent) {
      // Update last_active_at
      await supabaseAdmin
        .from('students')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', matchedStudent.id);

      return NextResponse.json({
        success: true,
        isNew: false,
        student: matchedStudent,
      });
    }

    // New student starts at 0 coins, 0 xp, 0 streak!
    const newStudent = {
      name: cleanName,
      grade: studentGrade,
      region: region?.trim() || 'Toshkent shahri',
      school: school?.trim() || '',
      parent_name: parentName?.trim() || "Ota-ona",
      parent_phone: cleanPhone,
      coins: 0,
      xp: 0,
      streak: 0,
      last_active_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    const { data: inserted, error } = await supabaseAdmin
      .from('students')
      .insert(newStudent)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      isNew: true,
      student: inserted,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server xatoligi' }, { status: 500 });
  }
}
