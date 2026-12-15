import React from 'react';
import { useLauncher } from '../context/LauncherContext';
import { ParticleCanvas } from './ParticleCanvas';

export const BackgroundLayer: React.FC = () => {
  const { profiles, selectedProfile, theme, activeTab } = useLauncher();

  // Deduplicate wallpapers so every profile wallpaper stays mounted for butter-smooth crossfade
  const uniqueWallpapers = Array.from(
    new Set([
      ...profiles.map((p) => p.wallpaper),
      ...(theme.customWallpaper ? [theme.customWallpaper] : []),
    ]),
  );

  const activeWallpaper = theme.customWallpaper ?? selectedProfile.wallpaper;
  const isHome = activeTab === 'play';

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0B0E14]">
      {uniqueWallpapers.map((src) => {
        const isActive = src === activeWallpaper;
        return (
          <img
            key={src}
            src={src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-all duration-[850ms] ease-out"
            style={{
              opacity: isActive ? (theme.mode === 'matte' ? 0.16 : isHome ? 0.92 : 0.34) : 0,
              transform: isActive ? 'scale(1.015)' : 'scale(1.055)',
              filter: isHome ? 'saturate(1.06)' : 'blur(6px) saturate(0.85)',
            }}
          />
        );
      })}

      {/* Editorial left-to-right scrim keeps text ultra legible while revealing the shader art on the right */}
      <div
        className="absolute inset-0 z-[1] transition-opacity duration-500"
        style={{
          background:
            theme.mode === 'matte'
              ? 'linear-gradient(180deg, rgba(11,14,20,0.88) 0%, rgba(11,14,20,0.96) 100%)'
              : isHome
                ? 'linear-gradient(95deg, rgba(9,12,18,0.92) 0%, rgba(9,12,18,0.72) 42%, rgba(9,12,18,0.22) 78%, rgba(9,12,18,0.45) 100%)'
                : 'linear-gradient(135deg, rgba(9,12,18,0.9) 0%, rgba(9,12,18,0.76) 55%, rgba(9,12,18,0.86) 100%)',
        }}
      />

      {/* Bottom dock vignette for crisp launch bar grounding */}
      <div
        className="absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,14,20,0.52) 0%, rgba(11,14,20,0.02) 26%, rgba(11,14,20,0.14) 68%, rgba(11,14,20,0.92) 100%)',
        }}
      />

      {/* Subtle ambient accent glow wash */}
      {theme.mode !== 'matte' && (
        <div
          className="absolute -bottom-24 right-[10%] z-[1] h-[420px] w-[520px] rounded-full blur-[120px] transition-colors duration-500"
          style={{
            background: `rgb(var(--accent-rgb) / ${theme.mode === 'cyberpunk' ? '0.24' : '0.14'})`,
          }}
        />
      )}

      {/* Animated floating particles */}
      <ParticleCanvas />
    </div>
  );
};
