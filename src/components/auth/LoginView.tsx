import React, { useState } from 'react';
import { ArrowRight, BookOpen, Lock, ShieldCheck } from 'lucide-react';
import { BelajarinLogo } from '../brand/BelajarinLogo';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { signInWithGoogle } from '../../lib/firebase';
import { Button, inputCls } from '../ui/Primitives';

interface Props {
  onOpenParentToken: (token: string) => void;
  authError?: string | null;
  portalMode?: 'tutor' | 'student' | null;
}

const HERO_IMG = '/src/assets/images/hero_belajarin_study_1798802666140.jpg';

export const LoginView: React.FC<Props> = ({ onOpenParentToken, authError, portalMode = null }) => {
  const isStudentPortal = portalMode === 'student';
  const isTutorPortal = portalMode === 'tutor';
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');

  const handleSignIn = async () => {
    setSigningIn(true);
    setLocalError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setLocalError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleParentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned) return;
    onOpenParentToken(cleaned);
  };

  const errorToShow = localError || authError;

  return (
    <div className="min-h-screen bg-[#FFF9F4] flex flex-col lg:flex-row">
      {/* Left editorial photo panel */}
      <div className="relative lg:w-[54%] min-h-[280px] sm:min-h-[340px] lg:min-h-screen overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12 pt-safe">
        <img
          src={HERO_IMG}
          alt="Meja belajar tenang dengan buku catatan dan lavender"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#322938]/82 via-[#4E3E57]/38 to-[#322938]/28"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <BelajarinLogo variant="light" size="md" />
          <PWAInstallButton className="bg-white/90 border-white/60 text-[#4E3E57] hover:bg-white shadow-xs" />
        </div>

        <div className="relative z-10 max-w-lg pt-10 lg:pt-0">
          <p className="text-xs font-medium tracking-[0.14em] text-[#E9BFD0] uppercase">
            belajar • bertumbuh • bersinar
          </p>
          <h1 className="mt-2.5 font-display text-2xl sm:text-4xl lg:text-[46px] font-semibold text-[#FFF9F4] leading-[1.15]">
            Ruang belajar privat yang hangat, rapi, dan bermakna.
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-[#FFF9F4]/85 leading-relaxed">
            Satu platform terpadu untuk mengelola profil siswa, kurikulum, jadwal sesi, tugas, kuis interaktif, laporan orang tua, serta administrasi SPP secara transparan.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#FFF9F4]/85">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-[#E9BFD0]" />
              Kurikulum &amp; Evaluasi Terstruktur
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D9EEF8]" />
              Akses Terpisah Tutor, Siswa &amp; Orang Tua
            </span>
          </div>
        </div>
      </div>

      {/* Right auth card panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16 pb-safe">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center lg:justify-start">
            <BelajarinLogo variant="primary" size="lg" showTagline />
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#322938] text-center lg:text-left">
            {isStudentPortal
              ? 'Portal Siswa Belajarin'
              : isTutorPortal
                ? 'Ruang Kerja Tutor'
                : 'Masuk ke Belajarin'}
          </h2>
          <p className="mt-2 text-sm text-[#6C5F73] leading-relaxed text-center lg:text-left">
            {isStudentPortal
              ? 'Masuk dengan akun Google kamu untuk melihat jadwal kelas, materi belajar, tugas, kuis, nilai, dan jurnal belajar.'
              : isTutorPortal
                ? 'Masuk menggunakan akun Google tutor terdaftar untuk mengelola siswa, jadwal, kurikulum, laporan orang tua, dan SPP.'
                : 'Gunakan akun Google terdaftar Anda untuk mengakses ruang kerja Tutor atau Portal Siswa sesuai hak akses.'}
          </p>

          {errorToShow && (
            <div className="mt-5 rounded-xl border border-[#EAC5CE] bg-[#FAF0F4] px-4 py-3 text-xs text-[#8E2B41] leading-relaxed">
              {errorToShow}
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl bg-[#766181] px-5 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-[#4E3E57] transition-all cursor-pointer disabled:opacity-60"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{signingIn ? 'Menghubungkan akun...' : 'Masuk dengan Google'}</span>
          </button>

          <p className="mt-4 text-xs text-[#6C5F73] leading-relaxed flex items-start gap-2">
            <Lock className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#8D78B8]" />
            <span>
              {isStudentPortal
                ? 'Jika jadwal atau tugas belum muncul setelah masuk, minta tutor menautkan akun Google kamu pada profil siswa.'
                : 'Pendaftaran tutor ditutup untuk umum. Akun siswa dibuat dan dihubungkan oleh tutor melalui menu Siswa Saya.'}
            </span>
          </p>

          {!isStudentPortal && (
            <>
              <div className="my-8 border-t border-[#EAE1DA]" />

              <div>
                <h3 className="font-display text-lg font-semibold text-[#322938]">
                  Akses Laporan Orang Tua
                </h3>
                <p className="mt-1 text-xs text-[#6C5F73] leading-relaxed">
                  Masukkan kode token laporan dari tutor atau buka tautan unik yang dibagikan kepada Anda.
                </p>
                <form onSubmit={handleParentSubmit} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Contoh: blj_a1b2c3..."
                    className={inputCls}
                    aria-label="Token laporan orang tua"
                  />
                  <Button type="submit" variant="soft" disabled={!tokenInput.trim()}>
                    Buka
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
