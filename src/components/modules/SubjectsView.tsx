import React, { useState } from 'react';
import { BookOpen, Edit2, Plus, Trash2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Subject } from '../../types/models';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const COLOR_MAP: Record<string, string> = {
  lavender: 'bg-[#EFEAF7] text-[#5B486B]',
  blue: 'bg-[#EFF7FC] text-[#2B6488]',
  rose: 'bg-[#FAF0F4] text-[#8E4B63]',
  green: 'bg-[#E9F5EE] text-[#216142]',
  amber: 'bg-[#FAF3E6] text-[#8F6014]',
};

export const SubjectsView: React.FC<Props> = ({
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    targetGrade: 'SD / SMP',
    colorToken: 'lavender',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', targetGrade: 'SD / SMP', colorToken: 'lavender' });
    setModalOpen(true);
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setForm({
      name: s.name,
      code: s.code,
      description: s.description || '',
      targetGrade: s.targetGrade || '',
      colorToken: s.colorToken || 'lavender',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateRecord('subjects', editing.id, form);
        notify('success', `Mata pelajaran ${form.name} diperbarui.`);
      } else {
        await createRecord('subjects', form);
        notify('success', `Mata pelajaran ${form.name} ditambahkan.`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan mata pelajaran.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteRecord('subjects', deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
      notify('success', 'Mata pelajaran dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mata Pelajaran"
        subtitle="Susun katalog mata pelajaran seperti Matematika, Bahasa Inggris, PAI, PKN, atau bidang khusus lainnya."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Mapel
          </Button>
        }
      />

      {data.subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Belum ada mata pelajaran"
          description="Tambahkan mata pelajaran pertama untuk mulai menyusun kurikulum, jadwal, dan tugas."
          action={<Button onClick={openCreate}>Tambah Mata Pelajaran</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.subjects.map((s) => {
            const studentCount = data.students.filter((st) =>
              (st.enrolledSubjectIds || []).includes(s.id),
            ).length;
            const materialsCount = data.materials.filter((m) => m.subjectId === s.id).length;
            const colorCls = COLOR_MAP[s.colorToken || 'lavender'] || COLOR_MAP.lavender;
            return (
              <Card key={s.id} className="p-6 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className={`px-2.5 py-1 rounded-lg font-mono text-xs font-medium ${colorCls}`}>
                    {s.code}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg text-[#6C5F73] hover:bg-[#EFEAF7] cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 rounded-lg text-[#6C5F73] hover:bg-[#FAF0F4] hover:text-[#B94A60] cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-[#322938]">{s.name}</h3>
                <p className="mt-1 text-xs text-[#6C5F73] leading-relaxed flex-1">
                  {s.description || 'Belum ada deskripsi mata pelajaran.'}
                </p>
                <div className="mt-5 pt-4 border-t border-[#F2EBE5] flex items-center justify-between text-xs text-[#6C5F73]">
                  <span>{s.targetGrade || 'Semua jenjang'}</span>
                  <span className="tabular-nums">
                    {studentCount} siswa · {materialsCount} materi
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Field label="Nama Mata Pelajaran" required>
                <input
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Matematika"
                  required
                />
              </Field>
            </div>
            <Field label="Kode" required>
              <input
                className={inputCls}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="MTK"
                maxLength={12}
                required
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Jenjang Target">
              <input
                className={inputCls}
                value={form.targetGrade}
                onChange={(e) => setForm({ ...form, targetGrade: e.target.value })}
                placeholder="SD / SMP / SMA"
              />
            </Field>
            <Field label="Nuansa Warna">
              <select
                className={selectCls}
                value={form.colorToken}
                onChange={(e) => setForm({ ...form, colorToken: e.target.value })}
              >
                <option value="lavender">Dream Lavender</option>
                <option value="rose">Rose Quartz</option>
                <option value="blue">Misty Blue</option>
                <option value="green">Sage Green</option>
                <option value="amber">Warm Champagne</option>
              </select>
            </Field>
          </div>
          <Field label="Deskripsi">
            <textarea
              className={inputCls}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Mata Pelajaran"
        message={`Hapus mata pelajaran "${deleteTarget?.name}" dari katalog Belajarin?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
};
