import React, { useMemo } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { generateHeadAvatarUrl } from '../utils/skinTextures';

interface AvatarHeadProps {
  skinId?: string;
  size?: number;
  className?: string;
}

export const AvatarHead: React.FC<AvatarHeadProps> = ({ skinId, size = 28, className = '' }) => {
  const { skins, activeSkin, customHeadMap } = useLauncher();

  const src = useMemo(() => {
    const target = skinId ? skins.find((s) => s.id === skinId) ?? activeSkin : activeSkin;
    if (customHeadMap[target.id]) return customHeadMap[target.id];
    return generateHeadAvatarUrl(target);
  }, [skinId, skins, activeSkin, customHeadMap]);

  return (
    <img
      src={src}
      alt="Player avatar"
      width={size}
      height={size}
      className={`pixelated shrink-0 rounded-[5px] border border-white/15 bg-slate-900 shadow-sm ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
