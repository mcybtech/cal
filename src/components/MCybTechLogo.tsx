import React from 'react';
import logoFullDark from '../assets/logo-full-dark.png';
import logoFullLight from '../assets/logo-full-light.png';
import logoIconDark from '../assets/logo-icon-dark.png';
import logoIconLight from '../assets/logo-icon-light.png';
import { useTheme } from '../context/ThemeContext';

interface Props {
  size?: number;
  className?: string;
  variant?: 'icon' | 'full';
  forceTheme?: 'dark' | 'light';
}

export default function MCybTechLogo({ size = 40, className = '', variant = 'icon', forceTheme }: Props) {
  let activeTheme: 'dark' | 'light' = 'dark';
  try {
    const themeContext = useTheme();
    if (themeContext?.theme) {
      activeTheme = themeContext.theme;
    }
  } catch {
    activeTheme = 'dark';
  }

  // If a component is sitting on a permanently dark container (like LoginPage or Dark Banner),
  // forceTheme="dark" ensures white typography that never vanishes.
  const effectiveTheme = forceTheme || activeTheme;
  const isLight = effectiveTheme === 'light';

  if (variant === 'full') {
    return (
      <img
        src={isLight ? logoFullLight : logoFullDark}
        alt="MCybTech"
        className={`inline-block object-contain select-none shrink-0 ${className}`}
        style={{ height: `${size}px`, width: 'auto', maxHeight: '100%' }}
        loading="eager"
        decoding="async"
      />
    );
  }

  return (
    <img
      src={isLight ? logoIconLight : logoIconDark}
      alt="MCybTech"
      width={size}
      height={size}
      className={`inline-block object-contain select-none shrink-0 ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
      }}
      loading="eager"
      decoding="async"
    />
  );
}
