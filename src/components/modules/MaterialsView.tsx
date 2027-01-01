import React, { useMemo, useState } from 'react';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { MaterialItem, MaterialType, Profile } from '../../types/models';
import { storage } from '../../lib/firebase';
import { isSafeUrl } from '../../lib/format';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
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

const TYPE_LABELS: Record<MaterialType, string> = {
  pdf: 'PDF',
  image: 'Gambar',
  document: 'Dokumen',
  presentation: 'Presentasi',
  video: 'Video',
  note: 'Catatan',
  worksheet: 'Worksheet',
};

export const MaterialsView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subjectId: '',
    gradeLevel: '',
    moduleTitle: '',
    topic: '',
    type: 'pdf' as MaterialType,
    url: '',
    contentNote: '',
    fileName: '',
    assignedStudentIds: [] as string[],
  });

  const filtered = useMemo(() => {
    return data.materials.filter((m) => {
      if (subjectFilter !== 'all' && m.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.topic || '').toLowerCase().includes(q) ||
        (m.moduleTitle || '').toLowerCase().includes(q)
      );
    });
  }, [data.materials, search, subjectFilter, typeFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      subjectId: data.subjects[0]?.id || '',
      gradeLevel: '',
      moduleTitle: '',
      topic: '',
      type: 'note',
      url: '',
      contentNote: '',
      fileName: '',
      assignedStudentIds: [],
    });
    setModalOpen(true);
  };

  const openEdit = (m: MaterialItem) => {
    setEditing(m);
    setForm({
      title: m.title,
      subjectId: m.subjectId,
      gradeLevel: m.gradeLevel || '',
      moduleTitle: m.moduleTitle || '',
      topic: m.topic || '',
      type: m.type,
      url: m.url || '',
      contentNote: m.contentNote || '',
      fileName: m.fileName || '',
      assignedStudentIds: m.assignedStudentIds || [],
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      notify('error', 'Ukuran file maksimal 15 MB.');
      return;
    }
    setUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageRef = ref(storage, `materials/${profile.uid}/${Date.now()}_${safeName}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setForm((prev) => ({ ...prev, url, fileName: file.name }));
      notify('success', `File ${file.name} berhasil diunggah ke Firebase Storage.`);
    } catch (err) {
      notify(
        'error',
        `Unggah ke Firebase Storage belum aktif atau ditolak (${err instanceof Error ? err.message : 'izin'}). Anda tetap dapat menempel tautan PDF/Google Drive/video.`,
      );
    } finally {
      setUploading(false);
    }
  };

  const toggleStudent = (id: string) => {
    setForm((prev) => ({
      ...prev,
      assignedStudentIds: prev.assignedStudentIds.includes(id)
        ? prev.assignedStudentIds.filter((s) => s !== id)
        : [...prev.assignedStudentIds, id],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subjectId) {
      notify('error', 'Judul dan mata pelajaran wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const subject = data.subjects.find((s) => s.id === form.subjectId);
      const assignedStudentAuthUids = form.assignedStudentIds
        .map((id) => data.students.find((s) => s.id === id)?.authUid)
        .filter((u): u is string => Boolean(u));

      const payload = {
        ...form,
        subjectName: subject?.name || '',
        assignedStudentAuthUids,
      };
      if (editing) {
        await updateRecord('materials', editing.id, payload);
        notify('success', 'Materi diperbarui.');
      } else {
        await createRecord('materials', payload);
        notify('success', 'Materi ditambahkan ke perpustakaan.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan materi.');
    } finally {
      setSaving(false);
    }
  };

  const getIcon = (t: MaterialType) => {
    if (t === 'video') return <Video className="h-4 w-4" />;
    if (t === 'image') return <ImageIcon className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Materi Belajar"
        subtitle={
          isTutor
            ? 'Perpustakaan terpusat untuk PDF, dokumen, presentasi, video, catatan, dan worksheet siswa.'
            : 'Akses seluruh materi dan catatan belajar yang ditugaskan kepada Anda.'
        }
        action={
          isTutor ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Materi
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#A497AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            className={`${inputCls} pl-10`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul materi, topik, atau modul..."
          />
        </div>
        <select
          className={`${selectCls} sm:w-48`}
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
        >
          <option value="all">Semua Mapel</option>
          {data.subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          className={`${selectCls} sm:w-44`}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">Semua Format</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" />}
          title="Perpustakaan materi masih kosong"
          description="Unggah atau tulis catatan materi pertama untuk dibagikan kepada siswa."
          action={isTutor ? <Button onClick={openCreate}>Tambah Materi Pertama</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m) => (
            <Card key={m.id} className="p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 text-xs text-[#766181]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {getIcon(m.type)}
                  {TYPE_LABELS[m.type]}
                </span>
                <span className="text-[#6C5F73]">{m.subjectName || '-'}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-[#322938] leading-snug">
                {m.title}
              </h3>
              <p className="mt-1 text-xs text-[#6C5F73]">
                {[m.gradeLevel, m.moduleTitle, m.topic].filter(Boolean).join(' · ') || 'Materi umum'}
              </p>
              {m.contentNote && (
                <p className="mt-3 text-xs text-[#5E5166] leading-relaxed line-clamp-3 flex-1">
                  {m.contentNote}
                </p>
              )}
              <div className="mt-4 pt-3 border-t border-[#F2EBE5] flex items-center justify-between gap-2">
                {m.url && isSafeUrl(m.url) ? (
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#766181] hover:text-[#4E3E57]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Berkas
                  </a>
                ) : (
                  <span className="text-[11px] text-[#6C5F73]">Catatan tersimpan</span>
                )}
                {isTutor && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(m)}>
                      Edit
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('materials', m.id);
                        await onRefresh();
                        notify('info', 'Materi dihapus.');
                      }}
                      className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Materi' : 'Tambah Materi Belajar'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Judul Materi" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
            <Field label="Format">
              <select
                className={selectCls}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as MaterialType })}
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Jenjang">
              <input
                className={inputCls}
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}
                placeholder="Kelas 9 SMP"
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Modul">
              <input
                className={inputCls}
                value={form.moduleTitle}
                onChange={(e) => setForm({ ...form, moduleTitle: e.target.value })}
              />
            </Field>
            <Field label="Topik">
              <input
                className={inputCls}
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Unggah File (Firebase Storage) atau Tempel Tautan">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                className={inputCls}
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://drive.google.com/... atau tautan video"
              />
              <label className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9CEE9] bg-[#EFEAF7] px-4 py-2 text-xs font-medium text-[#4E3E57] hover:bg-[#E1D7F0] cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Mengunggah...' : 'Unggah File'}
                <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
          </Field>
          <Field label="Isi Catatan / Ringkasan Materi">
            <textarea
              className={inputCls}
              rows={4}
              value={form.contentNote}
              onChange={(e) => setForm({ ...form, contentNote: e.target.value })}
            />
          </Field>
          <Field label="Bagikan kepada Siswa">
            <div className="flex flex-wrap gap-2">
              {data.students.map((s) => {
                const active = form.assignedStudentIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleStudent(s.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                      active
                        ? 'bg-[#EFEAF7] border-[#B7A6D9] text-[#4E3E57]'
                        : 'bg-white border-[#E2D8D0] text-[#6C5F73]'
                    }`}
                  >
                    {s.fullName}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Materi'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
