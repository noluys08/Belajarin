import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

interface Props {
  compact?: boolean;
  className?: string;
}

const IOSGuideModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#322938]/45 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Panduan pemasangan Belajarin di iOS"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white border border-[#EAE1DA] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/brand/belajarin-icon-lavender-rounded.png"
              alt="Belajarin"
              className="h-12 w-12 shrink-0 object-contain"
            />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#322938] leading-snug">
                Install Belajarin
              </h3>
              <p className="text-xs text-[#766181]">Panduan untuk iPhone &amp; iPad (Safari)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6C5F73] hover:bg-[#EFEAF7] cursor-pointer"
            aria-label="Tutup panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-sm text-[#5C5064] leading-relaxed">
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              1
            </span>
            <span>
              Ketuk ikon{' '}
              <strong className="text-[#322938] inline-flex items-center gap-1">
                <Share className="h-3.5 w-3.5 text-[#766181]" /> Share (Bagikan)
              </strong>{' '}
              di bilah Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              2
            </span>
            <span>
              Gulir ke bawah lalu pilih{' '}
              <strong className="text-[#322938] inline-flex items-center gap-1">
                <PlusSquare className="h-3.5 w-3.5 text-[#766181]" /> Add to Home Screen
              </strong>{' '}
              (Tambahkan ke Layar Utama).
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              3
            </span>
            <span>
              Ketuk <strong className="text-[#322938]">Add (Tambah)</strong> di sudut kanan atas untuk menampilkan ikon Belajarin di layar utama.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-[#766181] py-2.5 text-sm font-medium text-white hover:bg-[#5B456A] transition-colors cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

const AndroidGuideModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#322938]/45 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Panduan pemasangan Belajarin di Android"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white border border-[#EAE1DA] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/brand/belajarin-icon-lavender-rounded.png"
              alt="Belajarin"
              className="h-12 w-12 shrink-0 object-contain"
            />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#322938] leading-snug">
                Install Belajarin
              </h3>
              <p className="text-xs text-[#766181]">Panduan untuk Android &amp; Chrome</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6C5F73] hover:bg-[#EFEAF7] cursor-pointer"
            aria-label="Tutup panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-sm text-[#5C5064] leading-relaxed">
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              1
            </span>
            <span>
              Jika halaman dibuka dari WhatsApp atau pratinjau (ada tombol <strong className="text-[#322938]">×</strong> di kiri atas), ketuk{' '}
              <strong className="text-[#322938] inline-flex items-center gap-0.5">
                <MoreVertical className="h-3.5 w-3.5 text-[#766181]" />
              </strong>{' '}
              lalu pilih{' '}
              <strong className="text-[#322938] inline-flex items-center gap-1">
                <ExternalLink className="h-3 w-3 text-[#766181]" /> Buka di Chrome
              </strong>.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              2
            </span>
            <span>
              Di Chrome, ketuk menu titik tiga{' '}
              <strong className="text-[#322938] inline-flex items-center gap-0.5">
                <MoreVertical className="h-3.5 w-3.5 text-[#766181]" />
              </strong>{' '}
              di kanan atas.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAF7] text-xs font-semibold text-[#5B456A]">
              3
            </span>
            <span>
              Pilih <strong className="text-[#322938]">Instal aplikasi</strong> atau{' '}
              <strong className="text-[#322938]">Tambahkan ke layar utama</strong>, lalu konfirmasi{' '}
              <strong className="text-[#322938]">Instal</strong>.
            </span>
          </li>
        </ol>

        <p className="mt-4 rounded-xl bg-[#FAF7FC] border border-[#EAE1F0] px-3 py-2 text-[11px] text-[#6C5F73] leading-relaxed">
          Tips: Pastikan Anda membuka <strong className="text-[#4E3E57]">link hasil Publish</strong> (bukan tautan preview sementara) agar ikon Belajarin tetap tersimpan permanen.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-[#766181] py-2.5 text-sm font-medium text-white hover:bg-[#5B456A] transition-colors cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<Props> = ({ compact = false, className = '' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = () => {
    if (isInstallable) {
      install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      setShowAndroidGuide(true);
    }
  };

  if (!isInstallable && !isIOS && !isAndroid) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9CEE9] bg-[#EFEAF7] px-3.5 py-2 text-xs font-medium text-[#4E3E57] hover:bg-[#B7A6D9]/35 transition-all whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      >
        {isInstallable ? <Download className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
        {!compact && <span>Install Belajarin</span>}
      </button>
      <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <AndroidGuideModal open={showAndroidGuide} onClose={() => setShowAndroidGuide(false)} />
    </>
  );
};

/**
 * Subtle, dismissible Install Belajarin prompt bar for Android/Desktop Chrome
 * and iOS Safari. Respects dismissal in localStorage.
 */
export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, bannerDismissed, dismissBanner, install } =
    usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  if (isInstalled || bannerDismissed || (!isInstallable && !isIOS && !isAndroid)) return null;

  const handleAction = () => {
    if (isInstallable) {
      install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      setShowAndroidGuide(true);
    }
  };

  return (
    <>
      <div className="no-print fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-40 sm:w-[350px]">
        <div className="flex items-center gap-3 rounded-2xl bg-white border border-[#E2D8EB] p-3.5 shadow-lg">
          <img
            src="/brand/belajarin-icon-lavender-rounded.png"
            alt="Belajarin"
            className="h-11 w-11 shrink-0 object-contain"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#322938] leading-tight">Install Belajarin</p>
            <p className="text-[11px] text-[#6C5F73] mt-0.5 leading-snug">
              {isInstallable
                ? 'Pasang langsung ke layar utama Anda.'
                : isIOS
                  ? 'Tambahkan ke layar utama lewat Safari Share.'
                  : 'Buka di Chrome lalu pilih Instal aplikasi.'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleAction}
              className="rounded-xl bg-[#766181] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
            >
              {isInstallable ? 'Pasang' : 'Cara'}
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              className="rounded-lg p-1.5 text-[#9A8CA3] hover:bg-[#FAF6F2] hover:text-[#5C5064] cursor-pointer"
              aria-label="Tutup banner pemasangan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <AndroidGuideModal open={showAndroidGuide} onClose={() => setShowAndroidGuide(false)} />
    </>
  );
};

/**
 * Rich install status card used in SettingsView showing live installation state.
 */
export const PWAInstallCard: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[#E6DCE8] bg-[#FAF7FC] p-5">
      <div className="flex items-center gap-3.5 min-w-0">
        <img
          src="/brand/belajarin-icon-lavender-rounded.png"
          alt="Ikon Aplikasi Belajarin"
          className="h-12 w-12 shrink-0 object-contain"
        />
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-[#322938]">
            Aplikasi Belajarin (PWA)
          </h3>
          <p className="text-xs text-[#6C5F73] mt-0.5 leading-relaxed">
            {isInstalled
              ? 'Belajarin sudah berjalan dalam mode aplikasi standalone di perangkat ini.'
              : isInstallable
                ? 'Browser ini mendukung pemasangan langsung ke layar utama Android atau desktop.'
                : isIOS
                  ? 'Pasang di iPhone/iPad melalui menu Share → Add to Home Screen di Safari.'
                  : isAndroid
                    ? 'Jika dibuka di jendela pratinjau/WhatsApp, pilih Buka di Chrome lalu ketuk ⋮ → Instal aplikasi.'
                    : 'Buka melalui Chrome/Edge (Android/Desktop) atau Safari (iOS) lalu pilih Instal aplikasi.'}
          </p>
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-2">
        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#21704B] whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4" />
            Terpasang
          </span>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="inline-flex items-center gap-2 rounded-xl bg-[#766181] px-4 py-2 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Install Belajarin
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#766181] px-4 py-2 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Panduan iOS
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAndroidGuide(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#766181] px-4 py-2 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Cara Install
          </button>
        )}
      </div>

      <IOSGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <AndroidGuideModal open={showAndroidGuide} onClose={() => setShowAndroidGuide(false)} />
    </div>
  );
};
