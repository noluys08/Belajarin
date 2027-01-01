import React, { useMemo, useState } from 'react';
import { CalendarCheck2, Plus, Trash2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { AttendanceStatus, Profile } from '../../types/models';
import { currentMonthKey, formatDateID, todayISO } from '../../lib/format';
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
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STATUS_LABEL: Record<AttendanceStatus, { label: string; tone: 'green' | 'rose' | 'blue' | 'amber' }> = {
  present: { label: 'Hadir', tone: 'green' },
  absent: { label: 'Tidak Hadir', tone: 'rose' },
  excused: { label: 'Izin', tone: 'blue' },
  rescheduled: { label: 'Dijadwalkan Ulang', tone: 'amber' },
};

export const AttendanceView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [monthFilter, setMonthFilter] = useState(currentMonthKey());
  const [studentFilter, setStudentFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    subjectId: '',
    date: todayISO(),
    status: 'present' as AttendanceStatus,
    notes: '',
  });

  const filtered = useMemo(() => {
    return data.attendance.filter((a) => {
      if (monthFilter && !(a.date || '').startsWith(monthFilter)) return false;
      if (studentFilter !== 'all' && a.studentId !== studentFilter) return false;
      return true;
    });
  }, [data.attendance, monthFilter, studentFilter]);

  const summary = useMemo(() => {
    const total = filtered.length;
    const present = filtered.filter((a) => a.status === 'present').length;
    const absent = filtered.filter((a) => a.status === 'absent').length;
    const excused = filtered.filter((a) => a.status === 'excused').length;
    const rescheduled = filtered.filter((a) => a.status === 'rescheduled').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, excused, rescheduled, rate };
  }, [filtered]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.subjectId) return;
    const std = data.students.find((s) => s.id === form.studentId);
    const subj = data.subjects.find((s) => s.id === form.subjectId);
    try {
      await createRecord('attendance', {
        ...form,
        studentName: std?.fullName || '',
        studentAuthUid: std?.authUid || '',
        subjectName: subj?.name || '',
        scheduleId: '',
      });
      setModalOpen(false);
      await onRefresh();
      notify('success', 'Kehadiran berhasil dicatat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mencatat kehadiran.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Presensi & Kehadiran"
        subtitle="Pantau kehadiran harian dan bulanan beserta persentase tiap siswa."
        action={
          isTutor ? (
            <Button
              onClick={() => {
                setForm({
                  studentId: data.students[0]?.id || '',
                  subjectId: data.subjects[0]?.id || '',
                  date: todayISO(),
                  status: 'present',
                  notes: '',
                });
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Catat Kehadiran
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Persentase Hadir</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#322938] tabular-nums">
            {summary.rate}%
          </p>
          <p className="text-[11px] text-[#6C5F73]">{summary.present} dari {summary.total} sesi</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Hadir</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#21704B] tabular-nums">
            {summary.present}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Izin / Reschedule</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#2B6488] tabular-nums">
            {summary.excused + summary.rescheduled}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Tidak Hadir</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#A8384F] tabular-nums">
            {summary.absent}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="month"
          className={`${inputCls} w-auto`}
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
        />
        {isTutor && (
          <select
            className={`${selectCls} w-auto min-w-[180px]`}
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
          >
            <option value="all">Semua Siswa</option>
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName}</option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck2 className="h-6 w-6" />}
          title="Belum ada catatan presensi"
          description="Catat kehadiran siswa setiap sesi selesai agar persentase dihitung akurat."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAE1DA] bg-[#FCF9F6] text-left text-xs text-[#6C5F73]">
                  <th className="py-3 px-4 font-medium">Tanggal</th>
                  <th className="py-3 px-4 font-medium">Siswa</th>
                  <th className="py-3 px-4 font-medium">Mata Pelajaran</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Catatan</th>
                  {isTutor && <th className="py-3 px-4 text-right font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBE5]">
                {filtered.map((a) => {
                  const meta = STATUS_LABEL[a.status];
                  return (
                    <tr key={a.id} className="hover:bg-[#FCF9F6]">
                      <td className="py-3 px-4 tabular-nums text-[#322938]">{formatDateID(a.date)}</td>
                      <td className="py-3 px-4 font-medium text-[#322938]">{a.studentName || '-'}</td>
                      <td className="py-3 px-4 text-[#6C5F73]">{a.subjectName || '-'}</td>
                      <td className="py-3 px-4">
                        <StatusLabel label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#6C5F73]">{a.notes || '-'}</td>
                      {isTutor && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteRecord('attendance', a.id);
                              await onRefresh();
                              notify('info', 'Catatan presensi dihapus.');
                            }}
                            className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Catat Kehadiran">
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Siswa" required>
            <select
              className={selectCls}
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              required
            >
              <option value="">Pilih siswa...</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </Field>
          <Field label="Mata Pelajaran" required>
            <select
              className={selectCls}
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              required
            >
              <option value="">Pilih mapel...</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Tanggal" required>
              <input
                type="date"
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </Field>
            <Field label="Status" required>
              <select
                className={selectCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AttendanceStatus })}
              >
                <option value="present">Hadir</option>
                <option value="absent">Tidak Hadir</option>
                <option value="excused">Izin</option>
                <option value="rescheduled">Dijadwalkan Ulang</option>
              </select>
            </Field>
          </div>
          <Field label="Catatan">
            <textarea
              className={inputCls}
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Presensi</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
