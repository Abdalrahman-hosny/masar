import Link from "next/link";
import { notFound } from "next/navigation";
import { Rail } from "@/components/rail";
import { QuizRunner } from "@/components/quiz-runner";
import { getLesson, getQuizForLesson } from "@/lib/queries";

export const instant = false;

export default async function QuizPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();
  const quiz = getQuizForLesson(lessonId);
  if (!quiz) notFound();

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
        <Link href={`/lessons/${lessonId}`} className="text-sm font-bold text-forest">→ الدرس</Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{quiz.title}</h1>
        <p className="mt-2 text-sm text-ink/60">{lesson.subject_name} · {lesson.title} · {quiz.questions.length} أسئلة · النجاح من {quiz.pass_score}%</p>
        <div className="mt-8">
          <QuizRunner quizId={quiz.id} title={quiz.title} lessonId={lesson.id} passScore={quiz.pass_score} questions={quiz.questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options }))} />
        </div>
      </main>
    </>
  );
}
