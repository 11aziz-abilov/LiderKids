import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { findStudentsByPhone, isBotLinked } from '@/lib/students';
import { endStudentSession, getSessionStudentId, startStudentSession } from '@/lib/studentSession';

export const dynamic = 'force-dynamic';

/** The logged-in student's own data. */
export async function GET() {
  try {
    const studentId = await getSessionStudentId();
    if (!studentId) {
      return NextResponse.json({ error: 'Avval hisobingizga kiring' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('students')
      .select('*')
      .eq('id', studentId)
      .limit(1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ student: null });
    }

    return NextResponse.json({
      student: { ...data[0], isBotLinked: await isBotLinked(studentId) },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server xatoligi' }, { status: 500 });
  }
}

/** Log out of this device. */
export async function DELETE() {
  await endStudentSession();
  return NextResponse.json({ success: true });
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

      await startStudentSession(matchedStudent.id);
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

    await startStudentSession(inserted.id);
    return NextResponse.json({
      success: true,
      isNew: true,
      student: inserted,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server xatoligi' }, { status: 500 });
  }
}
