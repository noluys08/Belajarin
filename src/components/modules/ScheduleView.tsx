import React, { useMemo, useState } from 'react';
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Profile, ScheduleItem } from '../../types/models';
import { formatDateID, isSafeUrl, todayISO } from '../../lib/format';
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

export const ScheduleView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(todayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    subjectId: '',
    topic: '',
    date: todayISO(),
    startTime: '16:00',
    endTime: '17:30',
    mode: 'offline' as 'online' | 'offline',
    locationOrLink: '',
    status: 'scheduled' as ScheduleItem['status'],
    tutorNotes: '',
  });

  const calendarDays = useMemo(() => {
    if (viewMode === 'week') {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cursorDate, viewMode]);

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const s of data.schedules) {
      const arr = map.get(s.date) || [];
      arr.push(s);
      map.set(s.date, arr);
    }
    return map;
  }, [data.schedules]);

  const openCreate = (date = selectedDay) => {
    setEditing(null);
    setForm({
      studentId: data.students[0]?.id || '',
      subjectId: data.subjects[0]?.id || '',
      topic: '',
      date,
      startTime: '16:00',
      endTime: '17:30',
      mode: 'offline',
      locationOrLink: '',
      status: 'scheduled',
      tutorNotes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (s: ScheduleItem) => {
    setEditing(s);
    setForm({
      studentId: s.studentId,
      subjectId: s.subjectId,
      topic: s.topic,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      mode: s.mode,
      locationOrLink: s.locationOrLink || '',
      status: s.status,
      tutorNotes: s.tutorNotes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.subjectId || !form.topic.trim()) {
      notify('error', 'Siswa, mata pelajaran, dan topik wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const student = data.students.find((s) => s.id === form.studentId);
      const subject = data.subjects.find((s) => s.id === form.subjectId);
      const payload = {
        ...form,
        studentName: student?.fullName || '',
        studentAuthUid: student?.authUid || '',
        subjectName: subject?.name || '',
      };
      if (editing) {
        await updateRecord('schedules', editing.id, payload);
        notify('success', 'Jadwal berhasil diperbarui.');
      } else {
        await createRecord('schedules', payload);
        notify('success', 'Jadwal les baru ditambahkan.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan jadwal.');
    } finally {
      setSaving(false);
    }
  };

  const markCompleted = async (s: ScheduleItem) => {
    try {
      await updateRecord('schedules', s.id, { ...s, status: 'completed' });
      const exists = data.attendance.some((a) => a.scheduleId === s.id);
      if (!exists) {
        await createRecord('attendance', {
          studentId: s.studentId,
          studentName: s.studentName || '',
          studentAuthUid: s.studentAuthUid || '',
          scheduleId: s.id,
          subjectId: s.subjectId,
          subjectName: s.subjectName || '',
          date: s.date,
          status: 'present',
          notes: `Sesi selesai: ${s.topic}`,
        });
      }
      await onRefresh();
      notify('success', 'Sesi ditandai selesai dan kehadiran tercatat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal memperbarui sesi.');
    }
  };

  const selectedDayItems = schedulesByDate.get(selectedDay) || [];

  const shiftCursor = (dir: -1 | 1) => {
    if (viewMode === 'day') {
      const next = addDays(new Date(selectedDay), dir);
      const iso = format(next, 'yyyy-MM-dd');
      setSelectedDay(iso);
      setCursorDate(next);
    } else if (viewMode === 'week') {
      setCursorDate((d) => addDays(d, dir * 7));
    } else {
      setCursorDate((d) => new Date(d.getFullYear(), d.getMonth() + dir, 1));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal Kelas"
        subtitle={
          isTutor
            ? 'Atur sesi les tatap muka maupun online dalam tampilan bulanan, mingguan, dan harian.'
            : 'Lihat seluruh jadwal les pribadi Anda yang telah ditetapkan oleh tutor.'
        }
        action={
          isTutor ? (
            <Button onClick={() => openCreate()}>
              <Plus className="h-4 w-4" />
              Tambah Jadwal
            </Button>
          ) : undefined
        }
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftCursor(-1)}
            className="p-2 rounded-xl border border-[#E2D8D0] bg-white hover:bg-[#FAF6F2] cursor-pointer"
            aria-label="Periode sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-display text-lg font-semibold text-[#322938] min-w-[160px] text-center">
            {viewMode === 'day'
              ? formatDateID(selectedDay)
              : format(cursorDate, 'MMMM yyyy', { locale: idLocale })}
          </span>
          <button
            type="button"
            onClick={() => shiftCursor(1)}
            className="p-2 rounded-xl border border-[#E2D8D0] bg-white hover:bg-[#FAF6F2] cursor-pointer"
            aria-label="Periode berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCursorDate(new Date());
              setSelectedDay(todayISO());
            }}
          >
            Hari Ini
          </Button>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE6]">
          {(
            [
              ['month', 'Bulanan'],
              ['week', 'Mingguan'],
              ['day', 'Harian'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setViewMode(v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === v ? 'bg-white text-[#322938] shadow-xs' : 'text-[#6C5F73]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar View */}
      {viewMode !== 'day' && (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#EAE1DA] bg-[#FCF9F6] text-[11px] font-medium text-[#6C5F73] text-center">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
              <div key={d} className="py-2.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[#F0E8E2]">
            {calendarDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const items = schedulesByDate.get(iso) || [];
              const isToday = iso === todayISO();
              const isSelected = iso === selectedDay;
              const inMonth = viewMode === 'week' || isSameMonth(day, cursorDate);
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  className={`min-h-[78px] sm:min-h-[96px] p-1.5 sm:p-2 text-left transition-colors cursor-pointer align-top ${
                    isSelected ? 'bg-[#EFEAF7]/60' : inMonth ? 'bg-white hover:bg-[#FAF6F2]' : 'bg-[#FAF7F4] text-[#B5A9BC]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium tabular-nums ${
                        isToday
                          ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#766181] text-white'
                          : ''
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    {items.length > 0 && (
                      <span className="text-[10px] font-mono text-[#766181] tabular-nums">
                        {items.length}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {items.slice(0, 2).map((s) => (
                      <div
                        key={s.id}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] truncate ${
                          s.status === 'completed'
                            ? 'bg-[#E9F5EE] text-[#216142]'
                            : s.status === 'cancelled'
                              ? 'bg-[#F3ECE6] text-[#8C8094] line-through'
                              : s.mode === 'online'
                                ? 'bg-[#EFF7FC] text-[#2B6488]'
                                : 'bg-[#EFEAF7] text-[#4E3E57]'
                        }`}
                      >
                        {s.startTime} {s.studentName || s.subjectName}
                      </div>
                    ))}
                    {items.length > 2 && (
                      <span className="text-[10px] text-[#6C5F73] pl-1">+{items.length - 2} lagi</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* Selected Day Agenda */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#322938]">
            Agenda · {formatDateID(selectedDay)}
          </h2>
          {isTutor && (
            <Button variant="soft" size="sm" onClick={() => openCreate(selectedDay)}>
              <Plus className="h-3.5 w-3.5" />
              Sesi di Tanggal Ini
            </Button>
          )}
        </div>

        {selectedDayItems.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="h-5 w-5" />}
            title="Tidak ada sesi terjadwal"
            description="Pilih tanggal lain di kalender atau tambahkan sesi baru untuk tanggal ini."
          />
        ) : (
          <div className="space-y-3">
            {selectedDayItems.map((s) => (
              <Card key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6C5F73]">
                    <span className="font-mono font-semibold text-[#4E3E57] tabular-nums">
                      {s.startTime}–{s.endTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.subjectName || 'Mapel'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{s.studentName || 'Siswa'}</span>
                    <span aria-hidden="true">·</span>
                    <StatusLabel
                      label={
                        s.status === 'completed'
                          ? 'Selesai'
                          : s.status === 'cancelled'
                            ? 'Dibatalkan'
                            : s.status === 'rescheduled'
                              ? 'Dijadwalkan Ulang'
                              : 'Terjadwal'
                      }
                      tone={
                        s.status === 'completed'
                          ? 'green'
                          : s.status === 'cancelled'
                            ? 'muted'
                            : s.status === 'rescheduled'
                              ? 'amber'
                              : 'lavender'
                      }
                    />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#322938]">{s.topic}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6C5F73]">
                    <span className="inline-flex items-center gap-1">
                      {s.mode === 'online' ? <Video className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
                      {s.mode === 'online' ? 'Online' : 'Offline'}
                    </span>
                    {s.locationOrLink &&
                      (s.mode === 'online' && isSafeUrl(s.locationOrLink) ? (
                        <a
                          href={s.locationOrLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#766181] underline hover:text-[#4E3E57]"
                        >
                          Buka Tautan Kelas
                        </a>
                      ) : (
                        <span>{s.locationOrLink}</span>
                      ))}
                  </div>
                  {isTutor && s.tutorNotes && (
                    <p className="text-xs text-[#6C5F73] pt-1">Catatan tutor: {s.tutorNotes}</p>
                  )}
                </div>

                {isTutor && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {s.status !== 'completed' && s.status !== 'cancelled' && (
                      <Button variant="soft" size="sm" onClick={() => markCompleted(s)}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Selesai
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => openEdit(s)}>
                      Edit
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('schedules', s.id);
                        await onRefresh();
                        notify('info', 'Jadwal dihapus.');
                      }}
                      className="p-2 rounded-lg text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Jadwal Kelas' : 'Jadwalkan Sesi Baru'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          </div>
          <Field label="Topik Pelajaran" required>
            <input
              className={inputCls}
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="Contoh: Persamaan Kuadrat & Latihan Soal"
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Tanggal" required>
              <input
                type="date"
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </Field>
            <Field label="Jam Mulai" required>
              <input
                type="time"
                className={inputCls}
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                required
              />
            </Field>
            <Field label="Jam Selesai" required>
              <input
                type="time"
                className={inputCls}
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                required
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Metode Kelas">
              <select
                className={selectCls}
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as 'online' | 'offline' })}
              >
                <option value="offline">Tatap Muka (Offline)</option>
                <option value="online">Online (Meet / Zoom)</option>
              </select>
            </Field>
            <Field label="Status">
              <select
                className={selectCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ScheduleItem['status'] })}
              >
                <option value="scheduled">Terjadwal</option>
                <option value="completed">Selesai</option>
                <option value="rescheduled">Dijadwalkan Ulang</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </Field>
          </div>
          <Field label={form.mode === 'online' ? 'Tautan Meeting' : 'Lokasi Pertemuan'}>
            <input
              className={inputCls}
              value={form.locationOrLink}
              onChange={(e) => setForm({ ...form, locationOrLink: e.target.value })}
              placeholder={form.mode === 'online' ? 'https://meet.google.com/...' : 'Alamat / ruang belajar'}
            />
          </Field>
          <Field label="Catatan Tutor (internal)">
            <textarea
              className={inputCls}
              rows={2}
              value={form.tutorNotes}
              onChange={(e) => setForm({ ...form, tutorNotes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Jadwal'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
