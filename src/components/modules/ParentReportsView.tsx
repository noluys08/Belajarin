import React, { useState } from 'react';
import { Timestamp, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Copy, ExternalLink, FileSpreadsheet, Plus, ShieldOff, Trash2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Profile, ReportRecord, ReportSummary } from '../../types/models';
import { db } from '../../lib/firebase';
import { currentMonthKey, generateSafeId, generateShareToken } from '../../lib/format';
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
  deleteRecord: (col: string, id: string) => Promise<void>;
  onOpenReportPreview: (token: string) => void;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const ParentReportsView: React.FC<Props> = ({
  profile,
  data,
  deleteRecord,
  onOpenReportPreview,
  onRefresh,
  notify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    periodLabel: `Laporan ${currentMonthKey()}`,
    expiresDays: 30,
    strengths: '',
    areasToImprove: '',
    tutorFeedback: '',
  });

  const buildSummary = (studentId: string): ReportSummary => {
    const att = data.attendance.filter((a) => a.studentId === studentId);
    const presentCount = att.filter((a) => a.status === 'present').length;
    const attendanceRate = att.length > 0 ? Math.round((presentCount / att.length) * 100) : 0;

    const grades = data.grades.filter((g) => g.studentId === studentId);
    const averageScore =
      grades.length > 0
        ? Math.round(grades.reduce((s, g) => s + (g.percentage || 0), 0) / grades.length)
        : 0;

    const assignments = data.assignments.filter((a) => a.studentId === studentId);
    const completedAssignments = assignments.filter((a) => a.status === 'completed').length;
    const quizzesCompleted = data.quizAttempts.filter((q) => q.studentId === studentId).length;
    const studentBadges = data.studentAchievements.filter((sa) => sa.studentId === studentId);

    const bySubj = new Map<string, { sum: number; count: number }>();
    for (const g of grades) {
      const k = g.subjectName || 'Lainnya';
      const cur = bySubj.get(k) || { sum: 0, count: 0 };
      bySubj.set(k, { sum: cur.sum + (g.percentage || 0), count: cur.count + 1 });
    }

    return {
      attendanceRate,
      presentCount,
      totalSessions: att.length,
      averageScore,
      completedAssignments,
      totalAssignments: assignments.length,
      quizzesCompleted,
      achievementsCount: studentBadges.length,
      totalPoints: studentBadges.reduce((s, b) => s + (b.points || 0), 0),
      subjects: Array.from(bySubj.entries()).map(([name, v]) => ({
        name,
        average: Math.round(v.sum / v.count),
        gradesCount: v.count,
      })),
      recentGrades: grades.slice(0, 8).map((g) => ({
        title: g.title,
        subject: g.subjectName || '-',
        score: g.score,
        maxScore: g.maxScore,
        percentage: g.percentage,
        date: g.gradedAt || '-',
      })),
      achievements: studentBadges.map((b) => b.achievementTitle || 'Lencana'),
    };
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const std = data.students.find((s) => s.id === form.studentId);
    if (!std) return;
    setSaving(true);
    try {
      const reportId = generateSafeId('rep');
      const token = generateShareToken();
      const expiresDate = new Date(Date.now() + Math.max(1, Number(form.expiresDays) || 30) * 86400000);
      const expiresAt = Timestamp.fromDate(expiresDate);
      const summary = buildSummary(std.id);
      const now = serverTimestamp();

      await setDoc(doc(db, 'report_records', reportId), {
        studentId: std.id,
        studentName: std.fullName,
        periodLabel: form.periodLabel.trim(),
        shareToken: token,
        isActive: true,
        expiresAt,
        strengths: form.strengths.trim(),
        areasToImprove: form.areasToImprove.trim(),
        tutorFeedback: form.tutorFeedback.trim(),
        summary,
        ownerId: profile.uid,
        createdAt: now,
        updatedAt: now,
      });

      await setDoc(doc(db, 'parent_access', token), {
        reportId,
        studentName: std.fullName,
        gradeLevel: std.gradeLevel || '',
        school: std.school || '',
        periodLabel: form.periodLabel.trim(),
        isActive: true,
        expiresAt,
        tutorName: data.settings?.tutorName || profile.displayName,
        strengths: form.strengths.trim(),
        areasToImprove: form.areasToImprove.trim(),
        tutorFeedback: form.tutorFeedback.trim(),
        summary,
        ownerId: profile.uid,
        createdAt: now,
        updatedAt: now,
      });

      setModalOpen(false);
      await onRefresh();
      notify('success', 'Laporan orang tua dan tautan aman berhasil dibuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat laporan.');
    } finally {
      setSaving(false);
    }
  };

  const revokeReport = async (rep: ReportRecord) => {
    try {
      await updateDoc(doc(db, 'report_records', rep.id), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'parent_access', rep.shareToken), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
      await onRefresh();
      notify('info', 'Tautan akses orang tua telah dicabut.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mencabut tautan.');
    }
  };

  const copyLink = async (token: string) => {
    const url = `${window.location.origin}/?report=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('success', 'Tautan laporan orang tua berhasil disalin.');
    } catch {
      notify('info', `Salin manual: ${url}`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Orang Tua"
        subtitle="Bagikan progres belajar siswa melalui tautan unik dengan masa berlaku dan tombol cabut akses kapan saja."
        action={
          <Button
            onClick={() => {
              setForm({
                studentId: data.students[0]?.id || '',
                periodLabel: `Laporan ${currentMonthKey()}`,
                expiresDays: 30,
                strengths: '',
                areasToImprove: '',
                tutorFeedback: '',
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Buat Laporan Baru
          </Button>
        }
      />

      {data.reports.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="h-6 w-6" />}
          title="Belum ada laporan orang tua"
          description="Buat laporan perkembangan siswa untuk dicetak sebagai PDF atau dibagikan lewat tautan aman."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.reports.map((rep) => (
            <Card key={rep.id} className="p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <StatusLabel
                    label={rep.isActive ? 'Tautan Aktif' : 'Dicabut'}
                    tone={rep.isActive ? 'green' : 'rose'}
                  />
                  <h3 className="font-display text-lg font-semibold text-[#322938] mt-1">
                    {rep.studentName || 'Siswa'} — {rep.periodLabel}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteRecord('report_records', rep.id);
                    await onRefresh();
                  }}
                  className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {rep.summary && (
                <p className="text-xs text-[#6C5F73] tabular-nums">
                  Kehadiran {rep.summary.attendanceRate}% · Rata-rata {rep.summary.averageScore}/100 · Tugas {rep.summary.completedAssignments}/{rep.summary.totalAssignments}
                </p>
              )}
              <div className="rounded-xl bg-[#FAF6F2] px-3 py-2 font-mono text-[11px] text-[#5B486B] truncate">
                Token: {rep.shareToken}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="primary" size="sm" onClick={() => onOpenReportPreview(rep.shareToken)}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Pratinjau &amp; PDF
                </Button>
                {rep.isActive && (
                  <>
                    <Button variant="soft" size="sm" onClick={() => copyLink(rep.shareToken)}>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Tautan
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => revokeReport(rep)}>
                      <ShieldOff className="h-3.5 w-3.5" />
                      Cabut Akses
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Laporan Orang Tua" size="lg">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Siswa" required>
              <select className={selectCls} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required>
                <option value="">Pilih siswa...</option>
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </select>
            </Field>
            <Field label="Label Periode" required>
              <input className={inputCls} value={form.periodLabel} onChange={(e) => setForm({ ...form, periodLabel: e.target.value })} required />
            </Field>
          </div>
          <Field label="Masa Berlaku Tautan (hari)">
            <input type="number" min={1} max={365} className={inputCls} value={form.expiresDays} onChange={(e) => setForm({ ...form, expiresDays: Number(e.target.value) })} />
          </Field>
          <Field label="Kekuatan & Perkembangan Positif">
            <textarea className={inputCls} rows={2} value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} />
          </Field>
          <Field label="Area yang Perlu Ditingkatkan">
            <textarea className={inputCls} rows={2} value={form.areasToImprove} onChange={(e) => setForm({ ...form, areasToImprove: e.target.value })} />
          </Field>
          <Field label="Umpan Balik Tutor untuk Orang Tua">
            <textarea className={inputCls} rows={3} value={form.tutorFeedback} onChange={(e) => setForm({ ...form, tutorFeedback: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyusun...' : 'Terbitkan Laporan'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
