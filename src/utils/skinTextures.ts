import type { CapePreset, SkinPalette, SkinPreset } from '../types/launcher';

export interface SkinPartTextures {
  headFront: string;
  headBack: string;
  headLeft: string;
  headRight: string;
  headTop: string;
  headBottom: string;
  hatFront: string;
  hatBack: string;
  hatLeft: string;
  hatRight: string;
  hatTop: string;
  torsoFront: string;
  torsoBack: string;
  torsoSide: string;
  torsoTop: string;
  armFront: string;
  armBack: string;
  armSide: string;
  armTop: string;
  armBottom: string;
  legFront: string;
  legBack: string;
  legSide: string;
  legBottom: string;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function fill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function generateHeadAvatarUrl(preset: SkinPreset): string {
  if (preset.customDataUrl) {
    return preset.customDataUrl;
  }
  const p = preset.palette;
  const [c, ctx] = makeCanvas(8, 8);
  fill(ctx, 0, 0, 8, 8, p.skin);
  // Hair cap
  fill(ctx, 0, 0, 8, 2, p.hair);
  fill(ctx, 0, 2, 1, 2, p.hairShade);
  fill(ctx, 7, 2, 1, 2, p.hairShade);
  fill(ctx, 2, 2, 1, 1, p.hair);
  fill(ctx, 5, 2, 1, 1, p.hair);
  // Slight cheek shading
  fill(ctx, 0, 7, 8, 1, p.skinShade);
  // Eyes
  fill(ctx, 1, 4, 2, 1, '#FFFFFF');
  fill(ctx, 5, 4, 2, 1, '#FFFFFF');
  fill(ctx, 2, 4, 1, 1, p.eyes);
  fill(ctx, 5, 4, 1, 1, p.eyes);
  // Brow/shade
  fill(ctx, 1, 3, 2, 1, p.hairShade);
  fill(ctx, 5, 3, 2, 1, p.hairShade);
  // Nose & mouth
  fill(ctx, 3, 5, 2, 1, p.skinShade);
  fill(ctx, 3, 6, 2, 1, '#6B4235');
  // Visor/hat accent pixel
  if (p.hatAccent) {
    fill(ctx, 1, 1, 6, 1, p.hatAccent);
    fill(ctx, 3, 1, 2, 1, '#FFFFFF');
  }
  return c.toDataURL();
}

export function generateProceduralTextures(p: SkinPalette, isSlim: boolean): SkinPartTextures {
  const armW = isSlim ? 3 : 4;

  // Head Front
  const [hfC, hf] = makeCanvas(8, 8);
  fill(hf, 0, 0, 8, 8, p.skin);
  fill(hf, 0, 0, 8, 2, p.hair);
  fill(hf, 0, 2, 1, 2, p.hairShade);
  fill(hf, 7, 2, 1, 2, p.hairShade);
  fill(hf, 1, 2, 1, 1, p.hair);
  fill(hf, 6, 2, 1, 1, p.hair);
  fill(hf, 1, 3, 2, 1, p.hairShade);
  fill(hf, 5, 3, 2, 1, p.hairShade);
  fill(hf, 1, 4, 2, 1, '#FFFFFF');
  fill(hf, 5, 4, 2, 1, '#FFFFFF');
  fill(hf, 2, 4, 1, 1, p.eyes);
  fill(hf, 5, 4, 1, 1, p.eyes);
  fill(hf, 3, 5, 2, 1, p.skinShade);
  fill(hf, 3, 6, 2, 1, '#6B4235');
  fill(hf, 0, 7, 8, 1, p.skinShade);

  // Head Back
  const [hbC, hb] = makeCanvas(8, 8);
  fill(hb, 0, 0, 8, 8, p.hair);
  fill(hb, 0, 5, 8, 3, p.hairShade);
  fill(hb, 1, 6, 6, 2, p.skinShade);
  fill(hb, 2, 2, 4, 2, p.hairShade);
  if (p.hatAccent) {
    fill(hb, 0, 1, 8, 1, p.hatAccent);
  }

  // Head Sides
  const [hsC, hs] = makeCanvas(8, 8);
  fill(hs, 0, 0, 8, 8, p.skin);
  fill(hs, 0, 0, 8, 3, p.hair);
  fill(hs, 0, 3, 5, 3, p.hair);
  fill(hs, 0, 6, 3, 2, p.hairShade);
  fill(hs, 5, 5, 1, 1, p.skinShade);
  if (p.hatAccent) {
    fill(hs, 0, 1, 8, 1, p.hatAccent);
  }

  // Head Top
  const [htC, ht] = makeCanvas(8, 8);
  fill(ht, 0, 0, 8, 8, p.hair);
  fill(ht, 2, 2, 4, 4, p.hairShade);
  fill(ht, 1, 1, 2, 1, p.hair);
  if (p.hatAccent) {
    fill(ht, 3, 0, 2, 8, p.hatAccent);
  }

  // Head Bottom
  const [hbotC, hbot] = makeCanvas(8, 8);
  fill(hbot, 0, 0, 8, 8, p.skinShade);

  // Outer Hat/Headset layer (semi-transparent accents!)
  const [hatFC, hatF] = makeCanvas(8, 8);
  if (p.hatAccent) {
    fill(hatF, 0, 1, 8, 1, p.hatAccent);
    fill(hatF, 2, 0, 4, 1, p.hairShade);
    fill(hatF, 0, 2, 1, 1, p.hatAccent);
    fill(hatF, 7, 2, 1, 1, p.hatAccent);
    // Subtle glowing visor corners
    fill(hatF, 0, 3, 1, 2, p.shirtAccent);
    fill(hatF, 7, 3, 1, 2, p.shirtAccent);
  }

  const [hatSC, hatS] = makeCanvas(8, 8);
  if (p.hatAccent) {
    fill(hatS, 0, 1, 8, 1, p.hatAccent);
    fill(hatS, 3, 3, 2, 2, p.shirtAccent);
    fill(hatS, 4, 4, 4, 1, p.hairShade);
  }

  const [hatTC, hatT] = makeCanvas(8, 8);
  if (p.hatAccent) {
    fill(hatT, 0, 0, 8, 1, p.hatAccent);
    fill(hatT, 0, 7, 8, 1, p.hatAccent);
    fill(hatT, 3, 2, 2, 4, p.shirtAccent);
  }

  const [hatBC, hatB] = makeCanvas(8, 8);
  if (p.hatAccent) {
    fill(hatB, 0, 1, 8, 1, p.hatAccent);
  }

  // Torso Front (8x12)
  const [tfC, tf] = makeCanvas(8, 12);
  fill(tf, 0, 0, 8, 12, p.shirt);
  if (p.jacket) {
    fill(tf, 0, 0, 2, 10, p.jacket);
    fill(tf, 6, 0, 2, 10, p.jacket);
    fill(tf, 0, 9, 8, 1, p.jacket);
  }
  // Collar V-neck skin
  fill(tf, 3, 0, 2, 1, p.skinShade);
  // Central chest emblem / glowing core
  fill(tf, 3, 2, 2, 5, p.shirtAccent);
  fill(tf, 2, 3, 4, 2, p.shirtAccent);
  fill(tf, 3, 3, 2, 1, '#FFFFFF');
  // Belt
  fill(tf, 0, 9, 8, 2, '#111827');
  fill(tf, 3, 9, 2, 2, p.hatAccent ?? p.shirtAccent);
  fill(tf, 0, 11, 8, 1, p.pants);

  // Torso Back
  const [tbC, tb] = makeCanvas(8, 12);
  fill(tb, 0, 0, 8, 12, p.jacket ?? p.shirt);
  fill(tb, 2, 1, 4, 1, p.shirtAccent);
  fill(tb, 3, 2, 2, 5, p.shirtAccent);
  fill(tb, 0, 9, 8, 2, '#111827');
  fill(tb, 0, 11, 8, 1, p.pants);

  // Torso Side
  const [tsC, ts] = makeCanvas(4, 12);
  fill(ts, 0, 0, 4, 12, p.jacket ?? p.shirt);
  fill(ts, 1, 2, 2, 5, p.shirt);
  fill(ts, 0, 9, 4, 2, '#111827');

  const [ttC, tt] = makeCanvas(8, 4);
  fill(tt, 0, 0, 8, 4, p.jacket ?? p.shirt);
  fill(tt, 2, 1, 4, 2, p.skinShade);

  // Arm Front/Back/Side (armW x 12)
  const [afC, af] = makeCanvas(armW, 12);
  fill(af, 0, 0, armW, 5, p.jacket ?? p.shirt);
  fill(af, 0, 3, armW, 1, p.shirtAccent);
  fill(af, 0, 5, armW, 2, p.shirt);
  fill(af, 0, 7, armW, 4, p.skin);
  fill(af, 0, 7, armW, 1, p.shirtAccent);
  fill(af, 0, 11, armW, 1, p.skinShade);

  const [asC, as] = makeCanvas(4, 12);
  fill(as, 0, 0, 4, 5, p.jacket ?? p.shirt);
  fill(as, 0, 3, 4, 1, p.shirtAccent);
  fill(as, 0, 5, 4, 2, p.shirt);
  fill(as, 0, 7, 4, 5, p.skin);
  fill(as, 0, 7, 4, 1, p.shirtAccent);

  const [atC, at] = makeCanvas(armW, 4);
  fill(at, 0, 0, armW, 4, p.jacket ?? p.shirt);
  fill(at, 0, 1, armW, 1, p.shirtAccent);

  const [abC, ab] = makeCanvas(armW, 4);
  fill(ab, 0, 0, armW, 4, p.skinShade);

  // Leg Front/Back/Side (4 x 12)
  const [lfC, lf] = makeCanvas(4, 12);
  fill(lf, 0, 0, 4, 8, p.pants);
  fill(lf, 1, 3, 2, 2, p.shirt);
  fill(lf, 0, 8, 4, 4, p.boots);
  fill(lf, 0, 8, 4, 1, p.shirtAccent);
  fill(lf, 0, 11, 4, 1, '#09090B');

  const [lsC, ls] = makeCanvas(4, 12);
  fill(ls, 0, 0, 4, 8, p.pants);
  fill(ls, 0, 8, 4, 4, p.boots);
  fill(ls, 0, 8, 4, 1, p.shirtAccent);

  const [lbC, lb] = makeCanvas(4, 4);
  fill(lb, 0, 0, 4, 4, '#09090B');

  return {
    headFront: hfC.toDataURL(),
    headBack: hbC.toDataURL(),
    headLeft: hsC.toDataURL(),
    headRight: hsC.toDataURL(),
    headTop: htC.toDataURL(),
    headBottom: hbotC.toDataURL(),
    hatFront: hatFC.toDataURL(),
    hatBack: hatBC.toDataURL(),
    hatLeft: hatSC.toDataURL(),
    hatRight: hatSC.toDataURL(),
    hatTop: hatTC.toDataURL(),
    torsoFront: tfC.toDataURL(),
    torsoBack: tbC.toDataURL(),
    torsoSide: tsC.toDataURL(),
    torsoTop: ttC.toDataURL(),
    armFront: afC.toDataURL(),
    armBack: afC.toDataURL(),
    armSide: asC.toDataURL(),
    armTop: atC.toDataURL(),
    armBottom: abC.toDataURL(),
    legFront: lfC.toDataURL(),
    legBack: lfC.toDataURL(),
    legSide: lsC.toDataURL(),
    legBottom: lbC.toDataURL(),
  };
}

export async function sliceUploadedSkin(dataUrl: string): Promise<{
  headUrl: string;
  textures: SkinPartTextures;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const crop = (sx: number, sy: number, sw: number, sh: number): string => {
        const [c, ctx] = makeCanvas(sw, sh);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        return c.toDataURL();
      };
      const isModern = img.height >= 64;
      const headFront = crop(8, 8, 8, 8);
      const hatFront = crop(40, 8, 8, 8);
      const [avatarC, avatarCtx] = makeCanvas(8, 8);
      avatarCtx.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8);
      avatarCtx.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8);

      resolve({
        headUrl: avatarC.toDataURL(),
        textures: {
          headFront,
          headBack: crop(24, 8, 8, 8),
          headRight: crop(0, 8, 8, 8),
          headLeft: crop(16, 8, 8, 8),
          headTop: crop(8, 0, 8, 8),
          headBottom: crop(16, 0, 8, 8),
          hatFront,
          hatBack: crop(56, 8, 8, 8),
          hatRight: crop(32, 8, 8, 8),
          hatLeft: crop(48, 8, 8, 8),
          hatTop: crop(40, 0, 8, 8),
          torsoFront: crop(20, 20, 8, 12),
          torsoBack: crop(32, 20, 8, 12),
          torsoSide: crop(16, 20, 4, 12),
          torsoTop: crop(20, 16, 8, 4),
          armFront: crop(44, 20, 4, 12),
          armBack: crop(52, 20, 4, 12),
          armSide: crop(40, 20, 4, 12),
          armTop: crop(44, 16, 4, 4),
          armBottom: crop(48, 16, 4, 4),
          legFront: isModern ? crop(20, 52, 4, 12) : crop(4, 20, 4, 12),
          legBack: isModern ? crop(28, 52, 4, 12) : crop(12, 20, 4, 12),
          legSide: isModern ? crop(16, 52, 4, 12) : crop(0, 20, 4, 12),
          legBottom: crop(8, 16, 4, 4),
        },
      });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export function generateCapeUrl(cape: CapePreset): string {
  const [c, ctx] = makeCanvas(10, 16);
  fill(ctx, 0, 0, 10, 16, cape.primary);
  // Subtle border trim
  fill(ctx, 0, 0, 10, 1, cape.secondary);
  fill(ctx, 0, 15, 10, 1, cape.secondary);
  fill(ctx, 0, 0, 1, 16, cape.secondary);
  fill(ctx, 9, 0, 1, 16, cape.secondary);

  if (cape.pattern === 'crest') {
    fill(ctx, 3, 4, 4, 6, cape.secondary);
    fill(ctx, 4, 5, 2, 4, cape.emblem);
    fill(ctx, 4, 3, 2, 1, cape.emblem);
    fill(ctx, 4, 11, 2, 2, cape.secondary);
  } else if (cape.pattern === 'portal') {
    fill(ctx, 2, 3, 6, 10, '#3B0764');
    fill(ctx, 3, 4, 4, 8, cape.secondary);
    fill(ctx, 4, 5, 2, 6, cape.emblem);
    fill(ctx, 2, 2, 1, 1, cape.emblem);
    fill(ctx, 7, 13, 1, 1, cape.emblem);
  } else if (cape.pattern === 'stripes') {
    fill(ctx, 1, 2, 8, 2, cape.secondary);
    fill(ctx, 1, 6, 8, 2, cape.secondary);
    fill(ctx, 4, 2, 2, 11, cape.emblem);
    fill(ctx, 3, 4, 4, 2, cape.emblem);
  } else if (cape.pattern === 'forge') {
    fill(ctx, 2, 4, 6, 2, cape.secondary);
    fill(ctx, 4, 4, 2, 9, cape.emblem);
    fill(ctx, 2, 10, 6, 2, cape.secondary);
    fill(ctx, 4, 2, 2, 1, cape.emblem);
  } else if (cape.pattern === 'star') {
    fill(ctx, 4, 3, 2, 10, cape.secondary);
    fill(ctx, 2, 6, 6, 2, cape.secondary);
    fill(ctx, 4, 6, 2, 2, cape.emblem);
    fill(ctx, 2, 2, 1, 1, cape.emblem);
    fill(ctx, 7, 11, 1, 1, cape.emblem);
  }
  return c.toDataURL();
}
