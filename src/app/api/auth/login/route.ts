import { NextResponse } from 'next/server';
import { findStudentsByPhone, isBotLinked } from '@/lib/students';
import { startStudentSession } from '@/lib/studentSession';

export const dynamic = 'force-dynamic';

/** Log in by parent phone; studentId only picks one of the children on that phone. */
export async function POST(request: Request) {
  try {
    const { phone, studentId } = await request.json();
    if (typeof phone !== 'string' || !phone) {
      return NextResponse.json({ error: 'phone talab qilinadi' }, { status: 400 });
    }

    const { students: found, error } = await findStudentsByPhone(phone);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const students = studentId ? found.filter((s) => s.id === studentId) : found;
    if (students.length === 0) {
      return NextResponse.json({ student: null });
    }

    // Several children can share one parent phone: let the user pick
    if (students.length > 1) {
      return NextResponse.json({
        student: null,
        choices: students.map((s) => ({ id: s.id, name: s.name, grade: s.grade })),
      });
    }

    const student = students[0];
    await startStudentSession(student.id);
    return NextResponse.json({
      student: { ...student, isBotLinked: await isBotLinked(student.id) },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server xatoligi' },
      { status: 500 }
    );
  }
}
