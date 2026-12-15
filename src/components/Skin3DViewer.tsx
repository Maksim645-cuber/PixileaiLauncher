import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CapePreset, SkinPreset } from '../types/launcher';
import {
  generateCapeUrl,
  generateProceduralTextures,
  sliceUploadedSkin,
  type SkinPartTextures,
} from '../utils/skinTextures';

interface Box3DProps {
  w: number;
  h: number;
  d: number;
  faces: {
    front?: string;
    back?: string;
    left?: string;
    right?: string;
    top?: string;
    bottom?: string;
  };
  transparent?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const FaceImg: React.FC<{
  src?: string;
  w: number;
  h: number;
  left: number;
  top: number;
  transform: string;
  transparent?: boolean;
}> = ({ src, w, h, left, top, transform, transparent }) => {
  if (!src && transparent) return null;
  return (
    <div
      style={{
        position: 'absolute',
        width: w,
        height: h,
        left,
        top,
        transform,
        backfaceVisibility: transparent ? 'visible' : 'hidden',
        backgroundColor: transparent ? 'transparent' : '#111827',
        backgroundImage: src ? `url(${src})` : undefined,
        backgroundSize: '100% 100%',
        imageRendering: 'pixelated',
      }}
    />
  );
};

const Box3D: React.FC<Box3DProps> = ({ w, h, d, faces, transparent, className, style }) => (
  <div
    className={className}
    style={{
      position: 'relative',
      width: w,
      height: h,
      transformStyle: 'preserve-3d',
      ...style,
    }}
  >
    <FaceImg src={faces.front} w={w} h={h} left={0} top={0} transform={`translateZ(${d / 2}px)`} transparent={transparent} />
    <FaceImg src={faces.back} w={w} h={h} left={0} top={0} transform={`rotateY(180deg) translateZ(${d / 2}px)`} transparent={transparent} />
    <FaceImg src={faces.left} w={d} h={h} left={(w - d) / 2} top={0} transform={`rotateY(90deg) translateZ(${w / 2}px)`} transparent={transparent} />
    <FaceImg src={faces.right} w={d} h={h} left={(w - d) / 2} top={0} transform={`rotateY(-90deg) translateZ(${w / 2}px)`} transparent={transparent} />
    <FaceImg src={faces.top} w={w} h={d} left={0} top={(h - d) / 2} transform={`rotateX(90deg) translateZ(${h / 2}px)`} transparent={transparent} />
    <FaceImg src={faces.bottom} w={w} h={d} left={0} top={(h - d) / 2} transform={`rotateX(-90deg) translateZ(${h / 2}px)`} transparent={transparent} />
  </div>
);

export type SkinPose = 'idle' | 'walk' | 'wave';

interface Skin3DViewerProps {
  skin: SkinPreset;
  cape: CapePreset;
  model: 'classic' | 'slim';
  pose: SkinPose;
  autoRotate: boolean;
  showOuterLayer: boolean;
  showCape: boolean;
  zoom: number;
}

export const Skin3DViewer: React.FC<Skin3DViewerProps> = ({
  skin,
  cape,
  model,
  pose,
  autoRotate,
  showOuterLayer,
  showCape,
  zoom,
}) => {
  const [rot, setRot] = useState({ x: -8, y: -24 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: -8,
    origY: -24,
  });

  const [uploadedTextures, setUploadedTextures] = useState<SkinPartTextures | null>(null);

  useEffect(() => {
    let active = true;
    if (skin.customDataUrl) {
      sliceUploadedSkin(skin.customDataUrl)
        .then((res) => {
          if (active) setUploadedTextures(res.textures);
        })
        .catch(() => {
          if (active) setUploadedTextures(null);
        });
    } else {
      setUploadedTextures(null);
    }
    return () => {
      active = false;
    };
  }, [skin.customDataUrl]);

  const textures = useMemo<SkinPartTextures>(() => {
    if (uploadedTextures) return uploadedTextures;
    return generateProceduralTextures(skin.palette, model === 'slim');
  }, [uploadedTextures, skin.palette, model]);

  const capeUrl = useMemo(() => (cape.pattern === 'none' ? '' : generateCapeUrl(cape)), [cape]);

  // Smooth auto-orbit when not dragging
  useEffect(() => {
    if (!autoRotate) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!dragRef.current.active) {
        setRot((r) => ({ ...r, y: r.y + dt * 26 }));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: rot.x,
      origY: rot.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRot({
      x: Math.max(-40, Math.min(35, dragRef.current.origX - dy * 0.4)),
      y: dragRef.current.origY + dx * 0.65,
    });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // Voxel unit = 8px
  const U = 8;
  const armW = model === 'slim' ? 3 * U : 4 * U;
  const torsoW = 8 * U;
  const torsoH = 12 * U;
  const limbH = 12 * U;
  const bodyD = 4 * U;
  const headS = 8 * U;
  const totalH = headS + torsoH + limbH; // 256px

  const armLClass =
    pose === 'walk' ? 'mc-walk-arm-l' : pose === 'wave' ? 'mc-idle-arm-l' : 'mc-idle-arm-l';
  const armRClass =
    pose === 'walk' ? 'mc-walk-arm-r' : pose === 'wave' ? 'mc-wave-arm-r' : 'mc-idle-arm-r';
  const legLClass = pose === 'walk' ? 'mc-walk-leg-l' : '';
  const legRClass = pose === 'walk' ? 'mc-walk-leg-r' : '';
  const capeClass = pose === 'walk' ? 'mc-cape-walk' : 'mc-cape-idle';

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="relative flex h-full w-full cursor-grab items-center justify-center overflow-hidden select-none active:cursor-grabbing"
      style={{ perspective: '980px', touchAction: 'none' }}
    >
      {/* Glowing Pedestal */}
      <div
        className="pointer-events-none absolute bottom-12 h-24 w-56 rounded-full blur-3xl opacity-55 transition-colors duration-500"
        style={{
          background:
            'radial-gradient(ellipse at center, rgb(var(--accent-rgb) / 0.7) 0%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none absolute bottom-[62px] h-10 w-44 rounded-full border opacity-60 transition-colors duration-500"
        style={{
          borderColor: 'rgb(var(--accent-rgb) / 0.55)',
          transform: 'rotateX(76deg)',
          boxShadow: '0 0 28px rgb(var(--accent-rgb) / 0.45), inset 0 0 20px rgb(var(--accent-rgb) / 0.25)',
        }}
      />

      {/* 3D Character Rig */}
      <div
        className={pose === 'walk' ? 'mc-bob' : ''}
        style={{
          transformStyle: 'preserve-3d',
          transform: `scale(${zoom}) rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          width: torsoW,
          height: totalH,
          position: 'relative',
          transition: dragRef.current.active ? 'none' : 'transform 120ms linear',
        }}
      >
        {/* HEAD */}
        <div
          className={pose === 'idle' ? 'mc-head-idle' : ''}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: headS,
            height: headS,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 100%',
          }}
        >
          <Box3D
            w={headS}
            h={headS}
            d={headS}
            faces={{
              front: textures.headFront,
              back: textures.headBack,
              left: textures.headLeft,
              right: textures.headRight,
              top: textures.headTop,
              bottom: textures.headBottom,
            }}
          />
          {showOuterLayer && (
            <Box3D
              w={headS + 5}
              h={headS + 5}
              d={headS + 5}
              transparent
              style={{ position: 'absolute', top: -2.5, left: -2.5 }}
              faces={{
                front: textures.hatFront,
                back: textures.hatBack,
                left: textures.hatLeft,
                right: textures.hatRight,
                top: textures.hatTop,
              }}
            />
          )}
        </div>

        {/* TORSO */}
        <div style={{ position: 'absolute', top: headS, left: 0, transformStyle: 'preserve-3d' }}>
          <Box3D
            w={torsoW}
            h={torsoH}
            d={bodyD}
            faces={{
              front: textures.torsoFront,
              back: textures.torsoBack,
              left: textures.torsoSide,
              right: textures.torsoSide,
              top: textures.torsoTop,
              bottom: textures.legBottom,
            }}
          />
        </div>

        {/* RIGHT ARM (viewer's left) */}
        <div
          className={armRClass}
          style={{
            position: 'absolute',
            top: headS,
            left: -armW,
            width: armW,
            height: limbH,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 10px',
          }}
        >
          <Box3D
            w={armW}
            h={limbH}
            d={bodyD}
            faces={{
              front: textures.armFront,
              back: textures.armBack,
              left: textures.armSide,
              right: textures.armSide,
              top: textures.armTop,
              bottom: textures.armBottom,
            }}
          />
        </div>

        {/* LEFT ARM (viewer's right) */}
        <div
          className={armLClass}
          style={{
            position: 'absolute',
            top: headS,
            left: torsoW,
            width: armW,
            height: limbH,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 10px',
          }}
        >
          <Box3D
            w={armW}
            h={limbH}
            d={bodyD}
            faces={{
              front: textures.armFront,
              back: textures.armBack,
              left: textures.armSide,
              right: textures.armSide,
              top: textures.armTop,
              bottom: textures.armBottom,
            }}
          />
        </div>

        {/* RIGHT LEG */}
        <div
          className={legRClass}
          style={{
            position: 'absolute',
            top: headS + torsoH,
            left: 0,
            width: 4 * U,
            height: limbH,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 0%',
          }}
        >
          <Box3D
            w={4 * U}
            h={limbH}
            d={bodyD}
            faces={{
              front: textures.legFront,
              back: textures.legBack,
              left: textures.legSide,
              right: textures.legSide,
              top: textures.legBottom,
              bottom: textures.legBottom,
            }}
          />
        </div>

        {/* LEFT LEG */}
        <div
          className={legLClass}
          style={{
            position: 'absolute',
            top: headS + torsoH,
            left: 4 * U,
            width: 4 * U,
            height: limbH,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 0%',
          }}
        >
          <Box3D
            w={4 * U}
            h={limbH}
            d={bodyD}
            faces={{
              front: textures.legFront,
              back: textures.legBack,
              left: textures.legSide,
              right: textures.legSide,
              top: textures.legBottom,
              bottom: textures.legBottom,
            }}
          />
        </div>

        {/* CAPE */}
        {showCape && cape.pattern !== 'none' && capeUrl && (
          <div
            style={{
              position: 'absolute',
              top: headS + 2,
              left: -2,
              width: 68,
              height: 112,
              transformStyle: 'preserve-3d',
              transform: 'translateZ(-19px)',
              transformOrigin: '50% 0%',
            }}
          >
            <div
              className={capeClass}
              style={{
                width: 68,
                height: 112,
                transformStyle: 'preserve-3d',
                transformOrigin: '50% 0%',
              }}
            >
              <Box3D
                w={68}
                h={112}
                d={4}
                faces={{
                  front: capeUrl,
                  back: capeUrl,
                  left: capeUrl,
                  right: capeUrl,
                  top: capeUrl,
                  bottom: capeUrl,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
