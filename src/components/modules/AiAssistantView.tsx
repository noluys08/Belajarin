import React, { useEffect, useState } from 'react';
import { Copy, Printer, Sparkles, Wand2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import { Button, Card, Field, PageHeader, inputCls, selectCls } from '../ui/Primitives';

interface Props {
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const MODES = [
  ['practice_questions', 'Latihan Soal'],
  ['worksheet', 'Worksheet Siswa'],
  ['lesson_plan', 'Rencana Belajar'],
  ['learning_activities', 'Ide Aktivitas'],
  ['quiz_questions', 'Soal Kuis & Kunci'],
  ['performance_summary', 'Ringkasan Performa'],
  ['remedial_plan', 'Rencana Remedial'],
] as const;

export const AiAssistantView: React.FC<Props> = ({
  data,
  createRecord,
  onRefresh,
  notify,
}) => {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    mode: 'practice_questions',
    subject: 'Matematika',
    gradeLevel: 'Kelas 9 SMP',
    topic: '',
    difficulty: 'medium',
    questionType: 'Pilihan Ganda',
    count: 5,
    studentContext: '',
  });

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim()) {
      notify('error', 'Masukkan topik terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult('');
    try {
      const resp = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          count: Number(form.count) || 5,
        }),
      });
      const json = (await resp.json()) as { result?: string; error?: string };
      if (!resp.ok || !json.result) {
        setError(json.error || 'Gagal menghasilkan materi.');
        return;
      }
      setResult(json.result);
      await createRecord('ai_generations', {
        mode: form.mode,
        subject: form.subject,
        gradeLevel: form.gradeLevel,
        topic: form.topic.trim(),
        difficulty: form.difficulty,
        questionType: form.questionType,
        resultText: json.result.slice(0, 19500),
      });
      await onRefresh();
      notify('success', 'Materi AI berhasil disusun dan disimpan ke riwayat.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asisten Belajar AI"
        subtitle="Susun soal latihan, worksheet, rencana pembelajaran, kuis, hingga rekomendasi remedial langsung dari server."
      />

      {configured === false && (
        <div className="rounded-2xl border border-[#EAC5CE] bg-[#FAF0F4] px-5 py-4 text-sm text-[#8E2B41] leading-relaxed">
          Asisten AI belum aktif karena <strong>GEMINI_API_KEY</strong> belum dikonfigurasi pada server. Silakan atur kunci API di panel <strong>Settings &gt; Secrets</strong> untuk mengaktifkan fitur ini.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleGenerate} className="space-y-4">
            <Field label="Jenis Keluaran">
              <select className={selectCls} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                {MODES.map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mata Pelajaran" required>
                <input className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              </Field>
              <Field label="Jenjang / Kelas" required>
                <input className={inputCls} value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} required />
              </Field>
            </div>
            <Field label="Topik Spesifik" required>
              <input className={inputCls} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Contoh: Persamaan Kuadrat" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kesulitan">
                <select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="easy">Mudah</option>
                  <option value="medium">Sedang</option>
                  <option value="hard">Sulit</option>
                </select>
              </Field>
              <Field label="Jumlah Soal">
                <input type="number" min={1} max={20} className={inputCls} value={form.count} onChange={(e) => setForm({ ...form, count: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Jenis Soal">
              <select className={selectCls} value={form.questionType} onChange={(e) => setForm({ ...form, questionType: e.target.value })}>
                <option value="Pilihan Ganda">Pilihan Ganda</option>
                <option value="Benar atau Salah">Benar / Salah</option>
                <option value="Isian Singkat">Isian Singkat</option>
                <option value="Esai & Uraian">Esai &amp; Uraian</option>
                <option value="Campuran">Campuran</option>
              </select>
            </Field>
            <Field label="Catatan Konteks Siswa (opsional)">
              <textarea className={inputCls} rows={3} value={form.studentContext} onChange={(e) => setForm({ ...form, studentContext: e.target.value })} placeholder="Contoh: Anindhy masih bingung menentukan tanda negatif saat memfaktorkan." />
            </Field>
            <Button type="submit" disabled={loading || configured === false} className="w-full">
              <Wand2 className="h-4 w-4" />
              {loading ? 'Menyusun materi...' : 'Buat dengan AI'}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6 min-h-[380px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EAE1DA]">
            <h2 className="font-display text-lg font-semibold text-[#322938]">Hasil Asisten AI</h2>
            {result && (
              <div className="no-print flex gap-2">
                <Button
                  variant="soft"
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(result);
                    notify('success', 'Hasil disalin ke papan klip.');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin
                </Button>
                <Button variant="secondary" size="sm" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Cetak
                </Button>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-xl bg-[#FAF0F4] border border-[#EAC5CE] p-4 text-xs text-[#8E2B41]">
              {error}
            </div>
          )}

          {result ? (
            <div className="mt-4 text-sm text-[#322938] leading-relaxed whitespace-pre-wrap flex-1">
              {result}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-[#6C5F73]">
              <Sparkles className="h-8 w-8 text-[#B7A6D9] mb-3" />
              <p className="text-sm max-w-sm">
                Pilih jenis materi, mata pelajaran, jenjang, dan topik untuk menghasilkan bahan ajar siap pakai.
              </p>
            </div>
          )}
        </Card>
      </div>

      {data.aiHistory.length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-[#322938] mb-3">
            Riwayat Materi AI Tersimpan
          </h2>
          <div className="divide-y divide-[#F2EBE5]">
            {data.aiHistory.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setResult(h.resultText)}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-[#FCF9F6] px-2 -mx-2 rounded-lg cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-[#322938]">{h.topic}</p>
                  <p className="text-xs text-[#6C5F73]">
                    {h.subject} · {h.gradeLevel || '-'}
                  </p>
                </div>
                <span className="text-xs text-[#766181] font-medium">Buka</span>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
