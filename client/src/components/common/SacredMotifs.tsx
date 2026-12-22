import React from 'react';

export type SacredMotifVariant = 'lotus' | 'plough' | 'peacock';

export const SacredMotifIcon: React.FC<{ variant: SacredMotifVariant; className?: string }> = ({
  variant,
  className = '',
}) => {
  if (variant === 'plough') {
    return (
      <svg
        width="32"
        height="22"
        viewBox="0 0 36 24"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M5 17H28M12 17C14 11.5 18 9 23.5 9C27.5 9 30 6.5 31 3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M18 9V19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'peacock') {
    return (
      <svg
        width="28"
        height="24"
        viewBox="0 0 28 24"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M14 21C14 15 16 11.5 21 5.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M15.5 13C11.5 11.5 10.5 7 14 4C17.5 2.5 21.5 4.5 21 8.5C20.5 12 17.8 13.8 15.5 13Z"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <circle cx="16.4" cy="7.9" r="1.5" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      width="32"
      height="22"
      viewBox="0 0 32 22"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 3C13.8 6.8 13 10.5 16 15C19 10.5 18.2 6.8 16 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M16 15C11.2 13.8 7.5 10.5 6.5 6.5C10.5 7.5 13.5 10.4 16 15Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M16 15C20.8 13.8 24.5 10.5 25.5 6.5C21.5 7.5 18.5 10.4 16 15Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M5 18.5H27" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
};

export const SacredDivider: React.FC<{ variant: SacredMotifVariant }> = ({ variant }) => (
  <div className="ornament-divider" aria-hidden="true">
    <span className="ornament-divider__line" />
    <span className="ornament-divider__motif">
      <SacredMotifIcon variant={variant} />
    </span>
    <span className="ornament-divider__line" />
  </div>
);