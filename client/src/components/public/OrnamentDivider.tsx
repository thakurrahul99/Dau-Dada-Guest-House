import React from 'react';

export const OrnamentDivider: React.FC<{ light?: boolean }> = ({ light = false }) => {
  const stroke = light ? '#D9B468' : '#C69C4D';
  return (
    <div className="ornament-divider" aria-hidden="true">
      <span className="ornament-divider__line" />
      <svg width="24" height="20" viewBox="0 0 24 20" fill="none">
        <path
          d="M12 2C9 6 6 9 6 13.5V17H18V13.5C18 9 15 6 12 2Z"
          stroke={stroke}
          strokeWidth="1.35"
        />
        <circle cx="12" cy="12" r="1.5" fill={stroke} />
      </svg>
      <span className="ornament-divider__line" />
    </div>
  );
};
