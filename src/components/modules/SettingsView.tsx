import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Save } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Profile } from '../../types/models';
import { db } from '../../lib/firebase';
import { PWAInstallCard } from '../pwa/PWAInstallButton';
import { Button, Card, Field, PageHeader, inputCls } from '../ui/Primitives';

interface Props {
  profile: Profile;
  data: BelajarinDataset;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SettingsView: React.FC<Props> = ({ profile, data, onRefresh, notify }) => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tutorName: profile.displayName || '',
    tutorTitle: 'Tutor Privat Profesional',
    brandName: 'belajarin',
    tagline: 'Belajar. Bertumbuh. Bersinar.',
    phone: '',
    email: profile.email || '',
    academicYear: '2026/2027',
    currency: 'IDR',
    bankName: 'BCA',
    bankAccountNumber: '',
    bankAccountHolder: '',
    ewalletInfo: '',
    whatsappTemplate:
      'Halo {parentName}, ini pengingat lembut dari Belajarin mengenai biaya les {studentName} periode {period} sebesar {remainingBalance} (jatuh tempo {dueDate}). Terima kasih banyak.',
  });

  useEffect(() => {
    if (data.settings) {
      setForm({
        tutorName: data.settings.tutorName || profile.displayName || '',
        tutorTitle: data.settings.tutorTitle || '',
        brandName: data.settings.brandName || 'belajarin',
        tagline: data.settings.tagline || 'Belajar. Bertumbuh. Bersinar.',
        phone: data.settings.phone || '',
        email: data.settings.email || profile.email || '',
        academicYear: data.settings.academicYear || '2026/2027',
        currency: data.settings.currency || 'IDR',
        bankName: data.settings.bankName || '',
        bankAccountNumber: data.settings.bankAccountNumber || '',
        bankAccountHolder: data.settings.bankAccountHolder || '',
        ewalletInfo: data.settings.ewalletInfo || '',
        whatsappTemplate: data.settings.whatsappTemplate || '',
      });
    }
  }, [data.settings, profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ref = doc(db, 'app_settings', 'main');
      if (data.settings) {
        await updateDoc(ref, {
          ...form,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...form,
          ownerId: profile.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
      notify('success', 'Pengaturan Belajarin berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan"
        subtitle="Sesuaikan profil tutor, identitas aplikasi, tahun ajaran, informasi rekening pembayaran, serta pemasangan aplikasi."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#322938]">
            Profil Tutor &amp; Identitas Belajarin
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Tutor">
              <input className={inputCls} value={form.tutorName} onChange={(e) => setForm({ ...form, tutorName: e.target.value })} />
            </Field>
            <Field label="Gelar / Jabatan">
              <input className={inputCls} value={form.tutorTitle} onChange={(e) => setForm({ ...form, tutorTitle: e.target.value })} />
            </Field>
            <Field label="Nama Brand">
              <input className={inputCls} value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} />
            </Field>
            <Field label="Tagline">
              <input className={inputCls} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </Field>
            <Field label="Tahun Ajaran">
              <input className={inputCls} value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} />
            </Field>
            <Field label="Nomor Telepon / WA">
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#322938]">
            Pengaturan Pembayaran &amp; Template WhatsApp
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Nama Bank">
              <input className={inputCls} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
            </Field>
            <Field label="Nomor Rekening">
              <input className={inputCls} value={form.bankAccountNumber} onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })} />
            </Field>
            <Field label="Atas Nama">
              <input className={inputCls} value={form.bankAccountHolder} onChange={(e) => setForm({ ...form, bankAccountHolder: e.target.value })} />
            </Field>
          </div>
          <Field label="Informasi E-Wallet">
            <input className={inputCls} value={form.ewalletInfo} onChange={(e) => setForm({ ...form, ewalletInfo: e.target.value })} placeholder="GoPay / OVO / DANA" />
          </Field>
          <Field
            label="Template Pesan Pengingat WhatsApp"
            hint="Variabel tersedia: {parentName}, {studentName}, {period}, {remainingBalance}, {dueDate}"
          >
            <textarea className={inputCls} rows={3} value={form.whatsappTemplate} onChange={(e) => setForm({ ...form, whatsappTemplate: e.target.value })} />
          </Field>
        </Card>

        <PWAInstallCard />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-[#6C5F73]">Mata uang default: Rupiah ({form.currency})</span>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </Button>
        </div>
      </form>
    </div>
  );
};
