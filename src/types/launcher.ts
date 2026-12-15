export type NavTab = 'play' | 'profiles' | 'skins' | 'hub' | 'theme' | 'settings';

export type ModLoader = 'Vanilla' | 'Fabric' | 'Forge' | 'Custom';

export type ThemeMode = 'glass' | 'cyberpunk' | 'matte';

export type AccentId = 'emerald' | 'purple' | 'cyan' | 'crimson' | 'gold';

export interface AccentPreset {
  id: AccentId;
  name: string;
  hex: string;
  rgb: string;
  contrast: string;
  description: string;
}

export interface Profile {
  id: string;
  name: string;
  subtitle: string;
  loader: ModLoader;
  mcVersion: string;
  loaderVersion: string;
  wallpaper: string;
  lastPlayed: string;
  hoursPlayed: number;
  ramGb: number;
  estimatedFps: number;
  modCount: number;
  accentHint: string;
  serverIp?: string;
  /** Optional per-profile Java executable override (falls back to global setting) */
  javaPath?: string;
  /** Optional path to a real client.jar inside or outside the instance directory */
  customJarPath?: string;
}

export type AddonCategory = 'mod' | 'shader' | 'resourcepack' | 'modpack';

export interface HubAddon {
  id: string;
  name: string;
  slug: string;
  author: string;
  category: AddonCategory;
  source: 'Modrinth' | 'CurseForge';
  description: string;
  version: string;
  mcVersions: string[];
  loaders: ModLoader[];
  downloads: string;
  followers: string;
  updated: string;
  installed: boolean;
  enabled: boolean;
  fpsImpact: 'Boost' | 'Low' | 'Medium' | 'High';
  accentColor: string;
  installedFileName?: string;
  iconUrl?: string;
  iconKey:
    | 'sparkles'
    | 'zap'
    | 'sun'
    | 'layers'
    | 'compass'
    | 'cpu'
    | 'eye'
    | 'box'
    | 'flame'
    | 'shield'
    | 'map'
    | 'leaf';
}

export interface PlayerAccount {
  id: string;
  username: string;
  type: 'Microsoft' | 'Offline';
  uuid: string;
  skinId: string;
  capeId: string;
  customSkinUrl?: string;
}

export interface SkinPalette {
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  eyes: string;
  shirt: string;
  shirtAccent: string;
  jacket?: string;
  pants: string;
  boots: string;
  hatAccent?: string;
}

export interface SkinPreset {
  id: string;
  name: string;
  tag: string;
  model: 'classic' | 'slim';
  palette: SkinPalette;
  customDataUrl?: string;
}

export interface CapePreset {
  id: string;
  name: string;
  rarity: string;
  primary: string;
  secondary: string;
  emblem: string;
  pattern: 'none' | 'crest' | 'portal' | 'stripes' | 'forge' | 'star';
}

export interface ServerEntry {
  id: string;
  name: string;
  ip: string;
  online: boolean;
  players: number;
  maxPlayers: number;
  pingMs: number;
  version: string;
  tag: string;
}

export interface LauncherSettings {
  ramGb: number;
  systemRamGb: number;
  aikarFlags: boolean;
  customJvmArgs: string;
  javaPath: string;
  javaVersion: string;
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
  closeOnLaunch: 'keep' | 'hide' | 'close';
  discordRpc: boolean;
  autoUpdateMods: boolean;
  gameDir: string;
  nativeDecorations: boolean;
}

export interface SystemInfo {
  osName: string;
  osId: string;
  kernel: string;
  arch: string;
  displayServer: string;
  desktopEnv: string;
  isNvidia: boolean;
  totalRamGb: number;
  availableRamGb: number;
  defaultGameDir: string;
  dataHome: string;
  archlinuxJavaDefault: string | null;
}

export interface JavaRuntime {
  path: string;
  version: string;
  majorVersion: number;
  vendor: string;
  label: string;
  source: string;
  isDefault: boolean;
}

export type LaunchMode = 'simulated' | 'game' | 'script' | 'jvm_probe';

export interface ThemeSettings {
  accent: AccentId;
  mode: ThemeMode;
  radiusPx: number;
  blurPx: number;
  surfaceOpacity: number;
  particlesEnabled: boolean;
  customWallpaper: string | null;
}

export type LaunchPhase =
  | 'idle'
  | 'verifying'
  | 'loader'
  | 'allocating'
  | 'shaders'
  | 'launching'
  | 'running';

export interface LaunchLogLine {
  id: number;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'OK';
  thread: string;
  message: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'accent' | 'info' | 'warn';
}
