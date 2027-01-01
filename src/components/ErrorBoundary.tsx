import React from 'react';
import { BelajarinLogo } from './brand/BelajarinLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'Terjadi kesalahan saat memuat halaman.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) message = parsed.error;
    } catch {
      // plain message
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('Belajarin UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFF9F4] p-6">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#EAE1DA] p-8 text-center shadow-sm">
          <div className="flex justify-center">
            <BelajarinLogo variant="primary" size="md" showTagline />
          </div>
            <h1 className="mt-6 font-display text-2xl font-semibold text-[#322938]">
              Ada kendala sementara
            </h1>
            <p className="mt-2 text-sm text-[#6C5F73] leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl bg-[#766181] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#4E3E57] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
