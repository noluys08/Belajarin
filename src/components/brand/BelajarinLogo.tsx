import React from 'react';

interface BelajarinLogoProps {
  variant?: 'primary' | 'compact' | 'icon-light' | 'lockup' | 'light' | 'mono';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}

const ARTWORK_WIDTH = {
  sm: 'w-32',
  md: 'w-44',
  lg: 'w-56',
  xl: 'w-64 sm:w-72',
};

const ICON_SIZE = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const LOCKUP_TEXT = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

/**
 * Renders the official uploaded Belajarin brand assets preserving exact
 * proportions, colors, and soft luminosity without redrawing or distortion.
 */
export const BelajarinLogo: React.FC<BelajarinLogoProps> = ({
  variant = 'primary',
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  if (variant === 'compact') {
    return (
      <img
        src="/brand/belajarin-icon-lavender-rounded.png"
        alt="Belajarin"
        className={`${ICON_SIZE[size]} shrink-0 object-contain select-none ${className}`}
        draggable={false}
      />
    );
  }

  if (variant === 'icon-light') {
    return (
      <img
        src="/brand/belajarin-icon-light-rounded.png"
        alt="Belajarin"
        className={`${ICON_SIZE[size]} shrink-0 object-contain select-none ${className}`}
        draggable={false}
      />
    );
  }

  if (variant === 'lockup') {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <img
          src="/brand/belajarin-icon-lavender-rounded.png"
          alt="Ikon Belajarin"
          className={`${ICON_SIZE[size]} shrink-0 object-contain`}
          draggable={false}
        />
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-semibold tracking-[-0.02em] text-[#5B456A] whitespace-nowrap ${LOCKUP_TEXT[size]}`}
          >
            Belajarin
          </span>
          {showTagline && (
            <span className="mt-1 text-[10px] font-medium tracking-[0.08em] text-[#766181] whitespace-nowrap">
              belajar • bertumbuh • bersinar
            </span>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'light') {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <span className="inline-flex rounded-xl bg-white/90 p-0.5 shadow-sm ring-1 ring-white/40">
          <img
            src="/brand/belajarin-icon-light-rounded.png"
            alt="Ikon Belajarin"
            className={`${ICON_SIZE[size]} shrink-0 object-contain`}
            draggable={false}
          />
        </span>
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-semibold tracking-[-0.015em] text-[#FFF9F4] whitespace-nowrap drop-shadow-xs ${LOCKUP_TEXT[size]}`}
          >
            Belajarin
          </span>
          {showTagline && (
            <span className="mt-1 text-[10px] font-medium tracking-[0.08em] text-[#FFF9F4]/85 whitespace-nowrap">
              belajar • bertumbuh • bersinar
            </span>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'mono') {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <img
          src="/brand/belajarin-icon-lavender-rounded.png"
          alt="Ikon Belajarin"
          className={`${ICON_SIZE[size]} shrink-0 object-contain grayscale contrast-125`}
          draggable={false}
        />
        <span
          className={`font-display font-semibold tracking-[-0.02em] text-[#322938] whitespace-nowrap ${LOCKUP_TEXT[size]}`}
        >
          Belajarin
        </span>
      </div>
    );
  }

  // Primary official artwork (logo + orbit + star, optional tagline)
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <img
        src={showTagline ? '/brand/belajarin-logo.png' : '/brand/belajarin-mark.png'}
        alt="Belajarin — belajar • bertumbuh • bersinar"
        className={`${ARTWORK_WIDTH[size]} h-auto max-w-full rounded-2xl object-contain`}
        draggable={false}
      />
    </div>
  );
};
