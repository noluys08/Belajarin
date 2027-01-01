import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, Play, Plus, Trash2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Profile, QuizItem, QuizQuestion, QuizQuestionType } from '../../types/models';
import { todayISO } from '../../lib/format';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusLabel,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  profile: Profile;
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const QuizzesView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [quizModal, setQuizModal] = useState(false);
  const [questionQuiz, setQuestionQuiz] = useState<QuizItem | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [selectedStudentForPlay, setSelectedStudentForPlay] = useState('');

  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    gradeLevel: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    timeLimitMinutes: 15,
    status: 'published' as QuizItem['status'],
    assignedStudentIds: [] as string[],
  });

  const [qForm, setQForm] = useState({
    type: 'multiple_choice' as QuizQuestionType,
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: '',
    explanation: '',
    points: 20,
  });

  useEffect(() => {
    if (!activeQuiz || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [activeQuiz, secondsLeft]);

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizForm.title.trim() || !quizForm.subjectId) return;
    const subj = data.subjects.find((s) => s.id === quizForm.subjectId);
    const assignedStudentAuthUids = quizForm.assignedStudentIds
      .map((id) => data.students.find((s) => s.id === id)?.authUid)
      .filter((u): u is string => Boolean(u));
    try {
      await createRecord('quizzes', {
        ...quizForm,
        subjectName: subj?.name || '',
        totalPoints: 0,
        questionsCount: 0,
        assignedStudentAuthUids,
      });
      setQuizModal(false);
      await onRefresh();
      notify('success', 'Kuis baru berhasil dibuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat kuis.');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionQuiz || !qForm.prompt.trim()) return;
    const options =
      qForm.type === 'multiple_choice'
        ? [qForm.optA, qForm.optB, qForm.optC, qForm.optD].filter((o) => o.trim())
        : qForm.type === 'true_false'
          ? ['Benar', 'Salah']
          : [];
    try {
      const existingQs = data.quizQuestions.filter((q) => q.quizId === questionQuiz.id);
      await createRecord('quiz_questions', {
        quizId: questionQuiz.id,
        type: qForm.type,
        prompt: qForm.prompt.trim(),
        options,
        correctAnswer: qForm.correctAnswer.trim(),
        explanation: qForm.explanation.trim(),
        points: Number(qForm.points) || 10,
        orderIndex: existingQs.length + 1,
      });
      await updateRecord('quizzes', questionQuiz.id, {
        ...questionQuiz,
        questionsCount: existingQs.length + 1,
        totalPoints: (questionQuiz.totalPoints || 0) + (Number(qForm.points) || 10),
      });
      setQForm({
        type: 'multiple_choice',
        prompt: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        correctAnswer: '',
        explanation: '',
        points: 20,
      });
      await onRefresh();
      notify('success', 'Pertanyaan ditambahkan ke kuis.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menambah pertanyaan.');
    }
  };

  const startQuiz = (quiz: QuizItem) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setSecondsLeft((quiz.timeLimitMinutes || 10) * 60);
    setSelectedStudentForPlay(data.students[0]?.id || '');
  };

  const submitAttempt = async () => {
    if (!activeQuiz) return;
    const questions = data.quizQuestions.filter((q) => q.quizId === activeQuiz.id);
    let autoScore = 0;
    let maxScore = 0;
    let hasSubjective = false;
    for (const q of questions) {
      maxScore += q.points;
      const ans = (answers[q.id] || '').trim().toLowerCase();
      if (q.type === 'multiple_choice' || q.type === 'true_false') {
        if (ans && ans === (q.correctAnswer || '').trim().toLowerCase()) {
          autoScore += q.points;
        }
      } else {
        hasSubjective = true;
      }
    }
    const std = data.students.find((s) => s.id === selectedStudentForPlay) || data.students[0];
    try {
      await createRecord('quiz_attempts', {
        quizId: activeQuiz.id,
        quizTitle: activeQuiz.title,
        studentId: std?.id || profile.studentId || profile.uid,
        studentName: std?.fullName || profile.displayName,
        studentAuthUid: std?.authUid || profile.uid,
        answers,
        autoScore,
        manualScore: 0,
        totalScore: autoScore,
        maxScore,
        status: hasSubjective ? 'submitted' : 'graded',
        feedback: hasSubjective ? 'Menunggu penilaian esai/isian singkat oleh tutor.' : 'Dinilai otomatis oleh Belajarin.',
      });
      if (!hasSubjective && isTutor && maxScore > 0 && std) {
        await createRecord('grades', {
          studentId: std.id,
          studentName: std.fullName,
          studentAuthUid: std.authUid || '',
          subjectId: activeQuiz.subjectId,
          subjectName: activeQuiz.subjectName || '',
          sourceType: 'quiz',
          sourceId: activeQuiz.id,
          title: activeQuiz.title,
          score: autoScore,
          maxScore,
          percentage: Math.round((autoScore / maxScore) * 100),
          gradedAt: todayISO(),
          feedback: 'Nilai kuis otomatis.',
        });
      }
      setActiveQuiz(null);
      await onRefresh();
      notify('success', `Kuis terkumpul! Skor otomatis: ${autoScore}/${maxScore}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan hasil kuis.');
    }
  };

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kuis Interaktif"
        subtitle="Pilihan ganda, benar/salah, isian singkat, dan esai dengan timer serta penilaian otomatis."
        action={
          isTutor ? (
            <Button onClick={() => setQuizModal(true)}>
              <Plus className="h-4 w-4" />
              Buat Kuis
            </Button>
          ) : undefined
        }
      />

      {data.quizzes.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="Belum ada kuis"
          description="Buat kuis interaktif pertama untuk menguji pemahaman siswa secara menyenangkan."
          action={isTutor ? <Button onClick={() => setQuizModal(true)}>Buat Kuis Pertama</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.quizzes.map((q) => {
            const qs = data.quizQuestions.filter((item) => item.quizId === q.id);
            const attempts = data.quizAttempts.filter((a) => a.quizId === q.id);
            return (
              <Card key={q.id} className="p-5 flex flex-col">
                <div className="flex items-center justify-between text-xs text-[#6C5F73]">
                  <span>{q.subjectName || 'Mapel'}</span>
                  <StatusLabel
                    label={
                      q.difficulty === 'easy'
                        ? 'Mudah'
                        : q.difficulty === 'hard'
                          ? 'Sulit'
                          : 'Sedang'
                    }
                    tone={
                      q.difficulty === 'easy'
                        ? 'green'
                        : q.difficulty === 'hard'
                          ? 'rose'
                          : 'lavender'
                    }
                  />
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#322938]">{q.title}</h3>
                <p className="mt-1 text-xs text-[#6C5F73] line-clamp-2 flex-1">
                  {q.description || 'Evaluasi pemahaman materi.'}
                </p>
                <div className="mt-4 pt-3 border-t border-[#F2EBE5] flex items-center justify-between text-xs text-[#6C5F73] tabular-nums">
                  <span>{qs.length} soal · {q.timeLimitMinutes} mnt</span>
                  <span>{attempts.length} pengerjaan</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => startQuiz(q)}
                    disabled={qs.length === 0}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Mulai Kuis
                  </Button>
                  {isTutor && (
                    <>
                      <Button variant="soft" size="sm" onClick={() => setQuestionQuiz(q)}>
                        Kelola Soal
                      </Button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteRecord('quizzes', q.id);
                          await onRefresh();
                          notify('info', 'Kuis dihapus.');
                        }}
                        className="p-2 text-[#A497AC] hover:text-[#B94A60] cursor-pointer ml-auto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Attempt History */}
      {data.quizAttempts.length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-[#322938] mb-3">
            Riwayat Pengerjaan Kuis
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAE1DA] text-left text-xs text-[#6C5F73]">
                  <th className="py-2 pr-4 font-medium">Kuis</th>
                  <th className="py-2 pr-4 font-medium">Siswa</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Skor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBE5]">
                {data.quizAttempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#322938]">{a.quizTitle || 'Kuis'}</td>
                    <td className="py-2.5 pr-4 text-[#6C5F73]">{a.studentName || '-'}</td>
                    <td className="py-2.5 pr-4">
                      <StatusLabel
                        label={a.status === 'graded' ? 'Dinilai' : 'Menunggu Review'}
                        tone={a.status === 'graded' ? 'green' : 'amber'}
                      />
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs font-semibold text-[#4E3E57] tabular-nums">
                      {a.totalScore}/{a.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Quiz Modal */}
      <Modal open={quizModal} onClose={() => setQuizModal(false)} title="Buat Kuis Baru">
        <form onSubmit={handleSaveQuiz} className="space-y-4">
          <Field label="Judul Kuis" required>
            <input
              className={inputCls}
              value={quizForm.title}
              onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Mata Pelajaran" required>
              <select
                className={selectCls}
                value={quizForm.subjectId}
                onChange={(e) => setQuizForm({ ...quizForm, subjectId: e.target.value })}
                required
              >
                <option value="">Pilih mapel...</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Durasi (menit)">
              <input
                type="number"
                min={1}
                max={180}
                className={inputCls}
                value={quizForm.timeLimitMinutes}
                onChange={(e) => setQuizForm({ ...quizForm, timeLimitMinutes: Number(e.target.value) })}
              />
            </Field>
            <Field label="Tingkat Kesulitan">
              <select
                className={selectCls}
                value={quizForm.difficulty}
                onChange={(e) =>
                  setQuizForm({ ...quizForm, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })
                }
              >
                <option value="easy">Mudah</option>
                <option value="medium">Sedang</option>
                <option value="hard">Sulit</option>
              </select>
            </Field>
            <Field label="Status">
              <select
                className={selectCls}
                value={quizForm.status}
                onChange={(e) => setQuizForm({ ...quizForm, status: e.target.value as QuizItem['status'] })}
              >
                <option value="published">Terbit</option>
                <option value="draft">Draf</option>
                <option value="closed">Ditutup</option>
              </select>
            </Field>
          </div>
          <Field label="Deskripsi">
            <textarea
              className={inputCls}
              rows={2}
              value={quizForm.description}
              onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setQuizModal(false)}>Batal</Button>
            <Button type="submit">Buat Kuis</Button>
          </div>
        </form>
      </Modal>

      {/* Manage Questions Modal */}
      <Modal
        open={Boolean(questionQuiz)}
        onClose={() => setQuestionQuiz(null)}
        title={`Kelola Soal: ${questionQuiz?.title || ''}`}
        size="lg"
      >
        {questionQuiz && (
          <div className="space-y-6">
            <form onSubmit={handleAddQuestion} className="space-y-3 rounded-xl bg-[#FAF6F2] p-4 border border-[#EAE1DA]">
              <h3 className="text-sm font-semibold text-[#322938]">Tambah Pertanyaan Baru</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Jenis Soal">
                  <select
                    className={selectCls}
                    value={qForm.type}
                    onChange={(e) => setQForm({ ...qForm, type: e.target.value as QuizQuestionType })}
                  >
                    <option value="multiple_choice">Pilihan Ganda</option>
                    <option value="true_false">Benar / Salah</option>
                    <option value="short_answer">Isian Singkat</option>
                    <option value="essay">Esai</option>
                  </select>
                </Field>
                <Field label="Poin">
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={qForm.points}
                    onChange={(e) => setQForm({ ...qForm, points: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <Field label="Pertanyaan" required>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={qForm.prompt}
                  onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
                  required
                />
              </Field>
              {qForm.type === 'multiple_choice' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input className={inputCls} placeholder="Opsi A" value={qForm.optA} onChange={(e) => setQForm({ ...qForm, optA: e.target.value })} />
                  <input className={inputCls} placeholder="Opsi B" value={qForm.optB} onChange={(e) => setQForm({ ...qForm, optB: e.target.value })} />
                  <input className={inputCls} placeholder="Opsi C" value={qForm.optC} onChange={(e) => setQForm({ ...qForm, optC: e.target.value })} />
                  <input className={inputCls} placeholder="Opsi D" value={qForm.optD} onChange={(e) => setQForm({ ...qForm, optD: e.target.value })} />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Kunci Jawaban (persis)">
                  <input
                    className={inputCls}
                    value={qForm.correctAnswer}
                    onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })}
                    placeholder={qForm.type === 'true_false' ? 'Benar atau Salah' : 'Teks jawaban benar'}
                  />
                </Field>
                <Field label="Pembahasan (opsional)">
                  <input
                    className={inputCls}
                    value={qForm.explanation}
                    onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                  />
                </Field>
              </div>
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Tambahkan Soal
              </Button>
            </form>

            <div className="space-y-2">
              {data.quizQuestions
                .filter((q) => q.quizId === questionQuiz.id)
                .map((q: QuizQuestion, idx) => (
                  <div key={q.id} className="rounded-xl border border-[#EAE1DA] bg-white p-4 text-xs flex justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-[#322938]">
                        {idx + 1}. {q.prompt} ({q.points} poin)
                      </p>
                      {q.options && q.options.length > 0 && (
                        <p className="text-[#6C5F73]">Opsi: {q.options.join(' · ')}</p>
                      )}
                      {q.correctAnswer && (
                        <p className="text-[#21704B]">Kunci: {q.correctAnswer}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('quiz_questions', q.id);
                        await onRefresh();
                      }}
                      className="text-[#A497AC] hover:text-[#B94A60] cursor-pointer self-start"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Interactive Quiz Taker Modal */}
      <Modal
        open={Boolean(activeQuiz)}
        onClose={() => setActiveQuiz(null)}
        title={activeQuiz?.title || 'Kuis'}
        size="lg"
      >
        {activeQuiz && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EFEAF7]/60 px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#4E3E57] tabular-nums">
                <Clock className="h-4 w-4" />
                Sisa waktu: {formatTimer(secondsLeft)}
              </span>
              {isTutor && data.students.length > 0 && (
                <select
                  className="rounded-lg border border-[#D9CEE9] bg-white px-2.5 py-1 text-xs"
                  value={selectedStudentForPlay}
                  onChange={(e) => setSelectedStudentForPlay(e.target.value)}
                >
                  {data.students.map((s) => (
                    <option key={s.id} value={s.id}>Siswa: {s.fullName}</option>
                  ))}
                </select>
              )}
            </div>

            {data.quizQuestions
              .filter((q) => q.quizId === activeQuiz.id)
              .map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-[#EAE1DA] p-4 space-y-3">
                  <p className="text-sm font-medium text-[#322938]">
                    {idx + 1}. {q.prompt}{' '}
                    <span className="text-xs text-[#6C5F73]">({q.points} poin)</span>
                  </p>
                  {q.type === 'multiple_choice' || q.type === 'true_false' ? (
                    <div className="space-y-2">
                      {(q.options || []).map((opt) => (
                        <label
                          key={opt}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                            answers[q.id] === opt
                              ? 'border-[#8D78B8] bg-[#EFEAF7]/60 text-[#322938]'
                              : 'border-[#EAE1DA] hover:bg-[#FAF6F2] text-[#5E5166]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === opt}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      className={inputCls}
                      rows={q.type === 'essay' ? 4 : 2}
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Tulis jawabanmu di sini..."
                    />
                  )}
                </div>
              ))}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setActiveQuiz(null)}>Batal</Button>
              <Button onClick={submitAttempt}>
                <CheckCircle2 className="h-4 w-4" />
                Selesai &amp; Kirim Jawaban
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
