import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Award, BookOpen, CalendarCheck2, CheckCircle2, Printer } from 'lucide-react';
import { db } from '../../lib/firebase';
import type { ParentAccessRecord } from '../../types/models';
import { BelajarinLogo } from '../brand/BelajarinLogo';
import { Button, Card } from '../ui/Primitives';

interface Props {
  token: string;
  onBack: () => void;
}

export const ParentPortalView: React.FC<Props> = ({ token, onBack }) => {
  const [report, setReport] = useState<ParentAccessRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const snap = await getDoc(doc(db, 'parent_access', token));
        if (!active) return;
        if (!snap.exists()) {
          setError('Tautan laporan tidak ditemukan, sudah kedaluwarsa, atau telah dicabut oleh tutor.');
          setReport(null);
        } else {
          setReport({ id: snap.id, ...(snap.data() as Record<string, unknown>) } as ParentAccessRecord);
        }
      } catch {
        if (!active) return;
        setError('Tautan laporan tidak aktif, sudah kedaluwarsa, atau telah dicabut aksesnya.');
        setReport(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-[#FFF9F4] py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="no-print flex items-center justify-between gap-4 mb-6">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>
          {report && (
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </Button>
          )}
        </div>

        {loading && (
          <Card className="p-10 text-center">
            <p className="text-sm text-[#6C5F73]">Memuat laporan perkembangan belajar...</p>
          </Card>
        )}

        {!loading && error && (
          <Card className="p-10 text-center">
            <div className="flex justify-center mb-4">
              <BelajarinLogo variant="primary" size="md" showTagline />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#322938]">
              Laporan Tidak Dapat Diakses
            </h1>
            <p className="mt-2 text-sm text-[#6C5F73] max-w-md mx-auto leading-relaxed">{error}</p>
            <Button variant="primary" onClick={onBack} className="mt-6">
              Kembali ke Halaman Utama
            </Button>
          </Card>
        )}

        {!loading && report && (
          <div className="space-y-6">
            <Card className="print-card p-6 sm:p-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#EAE1DA]">
                <BelajarinLogo variant="primary" size="md" showTagline />
                <div className="sm:text-right">
                  <p className="text-xs font-medium text-[#766181]">Laporan Perkembangan Siswa</p>
                  <p className="font-display text-lg font-semibold text-[#322938]">
                    {report.periodLabel}
                  </p>
                  {report.tutorName && (
                    <p className="text-xs text-[#6C5F73]">Tutor: {report.tutorName}</p>
                  )}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#6C5F73]">Nama Siswa</span>
                  <p className="font-semibold text-[#322938] text-base">{report.studentName}</p>
                </div>
                <div>
                  <span className="text-xs text-[#6C5F73]">Jenjang / Kelas</span>
                  <p className="font-medium text-[#322938]">{report.gradeLevel || '-'}</p>
                </div>
                <div>
                  <span className="text-xs text-[#6C5F73]">Sekolah</span>
                  <p className="font-medium text-[#322938]">{report.school || '-'}</p>
                </div>
              </div>

              {report.summary && (
                <>
                  <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-xl bg-[#EFEAF7]/60 p-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#5B486B]">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        <span>Kehadiran</span>
                      </div>
                      <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
                        {report.summary.attendanceRate}%
                      </p>
                      <p className="text-[11px] text-[#6C5F73]">
                        {report.summary.presentCount} dari {report.summary.totalSessions} sesi
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAF0F4] p-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#8E4B63]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Rata-rata Nilai</span>
                      </div>
                      <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
                        {report.summary.averageScore}
                      </p>
                      <p className="text-[11px] text-[#6C5F73]">Dari data nilai tercatat</p>
                    </div>
                    <div className="rounded-xl bg-[#EFF7FC] p-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#2B6488]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Tugas Selesai</span>
                      </div>
                      <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
                        {report.summary.completedAssignments}/{report.summary.totalAssignments}
                      </p>
                      <p className="text-[11px] text-[#6C5F73]">
                        {report.summary.quizzesCompleted} kuis dikerjakan
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F6EFE9] p-4">
                      <div className="flex items-center gap-1.5 text-xs text-[#7B5D47]">
                        <Award className="h-3.5 w-3.5" />
                        <span>Pencapaian</span>
                      </div>
                      <p className="mt-1 font-display text-2xl font-semibold text-[#322938] tabular-nums">
                        {report.summary.achievementsCount}
                      </p>
                      <p className="text-[11px] text-[#6C5F73]">{report.summary.totalPoints} poin belajar</p>
                    </div>
                  </div>

                  {report.summary.subjects && report.summary.subjects.length > 0 && (
                    <div className="mt-8">
                      <h2 className="font-display text-lg font-semibold text-[#322938] mb-3">
                        Performa per Mata Pelajaran
                      </h2>
                      <div className="space-y-3">
                        {report.summary.subjects.map((subj) => (
                          <div key={subj.name} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium text-[#322938]">{subj.name}</span>
                              <span className="font-mono text-xs text-[#5B486B] tabular-nums">
                                {subj.average}/100 · {subj.gradesCount} nilai
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#EFEAF7] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#B7A6D9] to-[#766181]"
                                style={{ width: `${Math.min(100, Math.max(0, subj.average))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {report.summary.recentGrades && report.summary.recentGrades.length > 0 && (
                    <div className="mt-8">
                      <h2 className="font-display text-lg font-semibold text-[#322938] mb-3">
                        Rincian Nilai Terbaru
                      </h2>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[#EAE1DA] text-left text-xs text-[#6C5F73]">
                              <th className="py-2 pr-4 font-medium">Penilaian</th>
                              <th className="py-2 pr-4 font-medium">Mata Pelajaran</th>
                              <th className="py-2 pr-4 font-medium">Tanggal</th>
                              <th className="py-2 text-right font-medium">Nilai</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F3ECE6]">
                            {report.summary.recentGrades.map((g, i) => (
                              <tr key={`${g.title}-${i}`}>
                                <td className="py-2.5 pr-4 text-[#322938]">{g.title}</td>
                                <td className="py-2.5 pr-4 text-[#6C5F73]">{g.subject}</td>
                                <td className="py-2.5 pr-4 text-[#6C5F73] tabular-nums">{g.date}</td>
                                <td className="py-2.5 text-right font-mono text-xs font-medium text-[#4E3E57] tabular-nums">
                                  {g.score}/{g.maxScore} ({g.percentage}%)
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#EAE1DA]">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#322938]">
                    Kekuatan &amp; Perkembangan Positif
                  </h3>
                  <p className="mt-2 text-sm text-[#6C5F73] leading-relaxed whitespace-pre-line">
                    {report.strengths || 'Belum ada catatan kekuatan ditambahkan.'}
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#322938]">
                    Area untuk Ditingkatkan
                  </h3>
                  <p className="mt-2 text-sm text-[#6C5F73] leading-relaxed whitespace-pre-line">
                    {report.areasToImprove || 'Belum ada catatan area peningkatan ditambahkan.'}
                  </p>
                </div>
              </div>

              {report.tutorFeedback && (
                <div className="mt-6 rounded-xl bg-[#FAF6F2] border border-[#EAE1DA] p-5">
                  <h3 className="font-display text-base font-semibold text-[#322938]">
                    Catatan &amp; Umpan Balik Tutor
                  </h3>
                  <p className="mt-2 text-sm text-[#4E3E57] leading-relaxed whitespace-pre-line">
                    {report.tutorFeedback}
                  </p>
                </div>
              )}

              {report.summary?.achievements && report.summary.achievements.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#EAE1DA]">
                  <p className="text-xs font-medium text-[#6C5F73]">Lencana Pencapaian yang Diraih</p>
                  <p className="mt-1.5 text-sm text-[#4E3E57]">
                    {report.summary.achievements.join(' · ')}
                  </p>
                </div>
              )}

              <div className="mt-8 pt-4 border-t border-[#EAE1DA] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6C5F73]">
                <span>Akses khusus orang tua (hanya lihat).</span>
                <span>belajarin — Belajar. Bertumbuh. Bersinar.</span>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
