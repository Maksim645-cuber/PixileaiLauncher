import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACCENT_PRESETS,
  CAPE_PRESETS,
  DEFAULT_SETTINGS,
  DEFAULT_THEME,
  INITIAL_ACCOUNTS,
  INITIAL_ADDONS,
  INITIAL_PROFILES,
  INITIAL_SERVERS,
  SKIN_PRESETS,
} from '../data/defaults';
import {
  isTauriRuntime,
  listenMcExit,
  listenMcLog,
  nativeDetectJavaRuntimes,
  nativeEnsureInstanceDir,
  nativeGetSystemInfo,
  nativeLaunchInstance,
  nativeOpenInstanceFolder,
  nativeRemoveAddonFile,
  nativeStopInstance,
  nativeWindowClose,
  nativeWindowSetDecorations,
  nativeWindowToggleMaximize,
  nativeWindowMinimize,
} from '../services/tauriBridge';
import { installAddonToInstance } from '../services/modrinth';
import type {
  AccentPreset,
  CapePreset,
  HubAddon,
  JavaRuntime,
  LaunchLogLine,
  LaunchMode,
  LaunchPhase,
  LauncherSettings,
  NavTab,
  PlayerAccount,
  Profile,
  ServerEntry,
  SkinPreset,
  SystemInfo,
  ThemeSettings,
  ToastMessage,
} from '../types/launcher';

interface LaunchStatus {
  phase: LaunchPhase;
  progress: number;
  label: string;
  detail: string;
  profileId: string | null;
  elapsedSeconds: number;
  fpsHistory: number[];
  liveRamUsedGb: number;
  mode: LaunchMode;
  pid: number | null;
}

interface LauncherContextValue {
  isNative: boolean;
  systemInfo: SystemInfo | null;
  javaRuntimes: JavaRuntime[];
  detectJavaLoading: boolean;
  refreshJavaRuntimes: () => Promise<void>;

  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;

  profiles: Profile[];
  selectedProfileId: string;
  selectedProfile: Profile;
  selectProfile: (id: string) => void;
  createProfile: (profile: Omit<Profile, 'id'>) => void;
  updateProfile: (id: string, patch: Partial<Profile>) => void;
  duplicateProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  openInstanceDir: (profileId: string, subfolder?: string) => Promise<void>;

  addons: HubAddon[];
  toggleInstallAddon: (id: string) => void;
  installAddonRecord: (addon: HubAddon) => Promise<void>;
  toggleEnableAddon: (id: string) => void;

  accounts: PlayerAccount[];
  activeAccountId: string;
  activeAccount: PlayerAccount;
  switchAccount: (id: string) => void;
  addOfflineAccount: (username: string) => void;
  removeAccount: (id: string) => void;
  equipSkin: (skinId: string, customDataUrl?: string) => void;
  equipCape: (capeId: string) => void;

  skins: SkinPreset[];
  capes: CapePreset[];
  activeSkin: SkinPreset;
  activeCape: CapePreset;
  customHeadMap: Record<string, string>;
  registerCustomSkin: (name: string, dataUrl: string, headUrl: string, model: 'classic' | 'slim') => void;

  servers: ServerEntry[];
  activeServerId: string;
  activeServer: ServerEntry;
  setActiveServerId: (id: string) => void;

  theme: ThemeSettings;
  activeAccent: AccentPreset;
  updateTheme: (patch: Partial<ThemeSettings>) => void;
  resetTheme: () => void;

  settings: LauncherSettings;
  updateSettings: (patch: Partial<LauncherSettings>) => void;
  resetSettings: () => void;

  effectiveEstimatedFps: number;

  launch: LaunchStatus;
  logs: LaunchLogLine[];
  consoleOpen: boolean;
  setConsoleOpen: (open: boolean) => void;
  startLaunch: (profileId?: string) => void;
  stopLaunch: () => void;
  clearLogs: () => void;

  isWindowMaximized: boolean;
  setIsWindowMaximized: (v: boolean) => void;
  isWindowMinimized: boolean;
  setIsWindowMinimized: (v: boolean) => void;
  minimizeWindow: () => void;
  toggleMaximizeWindow: () => void;
  closeWindow: () => void;
  toggleNativeDecorations: (enabled: boolean) => void;

  quitDialogOpen: boolean;
  setQuitDialogOpen: (v: boolean) => void;

  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, tone?: 'accent' | 'info' | 'warn') => void;
  dismissToast: (id: string) => void;
}

const LauncherContext = createContext<LauncherContextValue | null>(null);

const STORAGE_KEY = 'pixileai-launcher-state-v1';

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (key in parsed && parsed[key] !== undefined) {
      return parsed[key] as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export const LauncherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isNative = useMemo(() => isTauriRuntime(), []);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [javaRuntimes, setJavaRuntimes] = useState<JavaRuntime[]>([]);
  const [detectJavaLoading, setDetectJavaLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('play');

  const [profiles, setProfiles] = useState<Profile[]>(() => loadPersisted('profiles', INITIAL_PROFILES));
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() =>
    loadPersisted('selectedProfileId', INITIAL_PROFILES[0].id),
  );
  const [addons, setAddons] = useState<HubAddon[]>(() => loadPersisted('addons', INITIAL_ADDONS));
  const [accounts, setAccounts] = useState<PlayerAccount[]>(() =>
    loadPersisted('accounts', INITIAL_ACCOUNTS),
  );
  const [activeAccountId, setActiveAccountId] = useState<string>(() =>
    loadPersisted('activeAccountId', INITIAL_ACCOUNTS[0].id),
  );
  const [customSkins, setCustomSkins] = useState<SkinPreset[]>([]);
  const [customHeadMap, setCustomHeadMap] = useState<Record<string, string>>({});

  const [servers, setServers] = useState<ServerEntry[]>(INITIAL_SERVERS);
  const [activeServerId, setActiveServerId] = useState<string>(INITIAL_SERVERS[0].id);

  const [theme, setTheme] = useState<ThemeSettings>(() => ({
    ...DEFAULT_THEME,
    ...loadPersisted<Partial<ThemeSettings>>('theme', {}),
  }));
  const [settings, setSettings] = useState<LauncherSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadPersisted<Partial<LauncherSettings>>('settings', {}),
  }));

  const [isWindowMaximized, setIsWindowMaximized] = useState(true);
  const [isWindowMinimized, setIsWindowMinimized] = useState(false);
  const [quitDialogOpen, setQuitDialogOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [launch, setLaunch] = useState<LaunchStatus>({
    phase: 'idle',
    progress: 0,
    label: 'Ready',
    detail: '',
    profileId: null,
    elapsedSeconds: 0,
    fpsHistory: [],
    liveRamUsedGb: 0,
    mode: isNative ? 'jvm_probe' : 'simulated',
    pid: null,
  });

  const [logs, setLogs] = useState<LaunchLogLine[]>([
    {
      id: 1,
      timestamp: nowTime(),
      level: 'OK',
      thread: 'launcher',
      message: isNative
        ? 'Pixileai Launcher v2.4.0 native Tauri v2 runtime initialized'
        : 'Pixileai Launcher v2.4.0 running in Web Preview mode (install/launch actions simulated)',
    },
  ]);

  const logIdRef = useRef(2);
  const launchTimersRef = useRef<number[]>([]);

  const appendLog = useCallback((level: LaunchLogLine['level'], thread: string, message: string, ts?: string) => {
    setLogs((prev) => [
      ...prev.slice(-180),
      { id: logIdRef.current++, timestamp: ts ?? nowTime(), level, thread, message },
    ]);
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'accent') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshJavaRuntimes = useCallback(async () => {
    if (!isNative) {
      pushToast(
        'Web Preview Mode',
        'Java auto-detection runs natively via /usr/lib/jvm & archlinux-java in the Tauri desktop app.',
        'info',
      );
      return;
    }
    setDetectJavaLoading(true);
    try {
      const list = await nativeDetectJavaRuntimes();
      setJavaRuntimes(list);
      if (list.length > 0) {
        const preferred = list.find((r) => r.isDefault) ?? list[0];
        setSettings((prev) => {
          const stillValid = list.some((r) => r.path === prev.javaPath);
          if (!stillValid) {
            return { ...prev, javaPath: preferred.path, javaVersion: preferred.label };
          }
          return prev;
        });
        appendLog('OK', 'java', `Detected ${list.length} Linux JVM runtime(s). Default: ${preferred.label}`);
        pushToast('Java scan complete', `Found ${list.length} runtime(s) on this system`);
      } else {
        appendLog('WARN', 'java', 'No Java runtime found. Install jre-openjdk via pacman -S jre-openjdk.');
        pushToast('No Java found', 'Install jre-openjdk via pacman', 'warn');
      }
    } catch (err) {
      appendLog('WARN', 'java', `Detection error: ${String(err)}`);
    } finally {
      setDetectJavaLoading(false);
    }
  }, [isNative, appendLog, pushToast]);

  // Bootstrap native Arch Linux system info, Java runtimes & live Tauri event listeners
  useEffect(() => {
    if (!isNative) return;

    let cancelled = false;
    let unlistenLog: (() => void) | null = null;
    let unlistenExit: (() => void) | null = null;

    (async () => {
      try {
        const info = await nativeGetSystemInfo();
        if (info && !cancelled) {
          setSystemInfo(info);
          setSettings((prev) => ({
            ...prev,
            systemRamGb: info.totalRamGb || prev.systemRamGb,
            ramGb: Math.min(prev.ramGb, Math.max(2, info.totalRamGb - 1)),
            gameDir:
              prev.gameDir === DEFAULT_SETTINGS.gameDir ? info.defaultGameDir : prev.gameDir,
          }));
          appendLog(
            'INFO',
            'system',
            `${info.osName} (${info.kernel}) • ${info.displayServer} • ${info.totalRamGb}GB RAM${info.isNvidia ? ' • NVIDIA (DMABUF guard enabled)' : ''}`,
          );
          if (info.archlinuxJavaDefault) {
            appendLog('INFO', 'java', `archlinux-java default: ${info.archlinuxJavaDefault}`);
          }
        }
      } catch (err) {
        appendLog('WARN', 'system', `Failed reading system info: ${String(err)}`);
      }

      if (!cancelled) {
        await refreshJavaRuntimes();
      }

      const l1 = await listenMcLog((evt) => {
        appendLog(evt.level, evt.thread, evt.message, evt.timestamp);
      });
      const l2 = await listenMcExit((evt) => {
        setLaunch((prev) => {
          if (prev.pid !== null && prev.pid !== evt.pid) return prev;
          return {
            phase: 'idle',
            progress: 0,
            label: 'Ready',
            detail: '',
            profileId: null,
            elapsedSeconds: 0,
            fpsHistory: [],
            liveRamUsedGb: 0,
            mode: 'jvm_probe',
            pid: null,
          };
        });
        if (evt.mode === 'jvm_probe') {
          pushToast(
            'JVM verification finished',
            `Real Java process exited with code ${evt.exitCode ?? 0}. See Console Logs for output.`,
            evt.exitCode === 0 ? 'accent' : 'warn',
          );
        } else {
          pushToast(
            'Minecraft exited',
            `Process PID ${evt.pid} exited (code ${evt.exitCode ?? 0})`,
            evt.exitCode === 0 ? 'info' : 'warn',
          );
        }
      });
      unlistenLog = l1;
      unlistenExit = l2;
    })();

    return () => {
      cancelled = true;
      unlistenLog?.();
      unlistenExit?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNative]);

  const activeAccent = useMemo(
    () => ACCENT_PRESETS.find((a) => a.id === theme.accent) ?? ACCENT_PRESETS[0],
    [theme.accent],
  );

  // Inject CSS custom properties live whenever theme changes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent-hex', activeAccent.hex);
    root.style.setProperty('--accent-rgb', activeAccent.rgb);
    root.style.setProperty('--accent-glow', `rgba(${activeAccent.rgb.replaceAll(' ', ', ')}, 0.38)`);
    root.style.setProperty('--accent-soft', `rgba(${activeAccent.rgb.replaceAll(' ', ', ')}, 0.14)`);
    root.style.setProperty('--accent-contrast', activeAccent.contrast);
    root.style.setProperty('--radius-px', `${theme.radiusPx}px`);
    root.style.setProperty('--ui-blur', `${theme.blurPx}px`);
    root.style.setProperty('--surface-alpha', `${theme.surfaceOpacity}`);
    root.setAttribute('data-theme-mode', theme.mode);
  }, [activeAccent, theme.radiusPx, theme.blurPx, theme.surfaceOpacity, theme.mode]);

  // Persist user preferences safely
  useEffect(() => {
    try {
      const safeTheme = {
        ...theme,
        customWallpaper:
          theme.customWallpaper && theme.customWallpaper.length > 2_000_000
            ? null
            : theme.customWallpaper,
      };
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profiles,
          selectedProfileId,
          addons,
          accounts,
          activeAccountId,
          theme: safeTheme,
          settings,
        }),
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [profiles, selectedProfileId, addons, accounts, activeAccountId, theme, settings]);

  // Subtle live server population jitter
  useEffect(() => {
    const id = window.setInterval(() => {
      setServers((prev) =>
        prev.map((srv) => {
          const delta = Math.floor(Math.random() * 19) - 9;
          const pingDelta = Math.floor(Math.random() * 3) - 1;
          return {
            ...srv,
            players: Math.max(12, Math.min(srv.maxPlayers, srv.players + delta)),
            pingMs: Math.max(9, Math.min(180, srv.pingMs + pingDelta)),
          };
        }),
      );
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) ?? profiles[0],
    [profiles, selectedProfileId],
  );

  // Ensure selected instance directory exists in Tauri mode
  useEffect(() => {
    if (!isNative) return;
    nativeEnsureInstanceDir(selectedProfile.id, settings.gameDir).catch(() => undefined);
  }, [isNative, selectedProfile.id, settings.gameDir]);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? accounts[0],
    [accounts, activeAccountId],
  );

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) ?? servers[0],
    [servers, activeServerId],
  );

  const skins = useMemo(() => [...customSkins, ...SKIN_PRESETS], [customSkins]);

  const activeSkin = useMemo(
    () => skins.find((s) => s.id === activeAccount.skinId) ?? SKIN_PRESETS[0],
    [skins, activeAccount.skinId],
  );

  const activeCape = useMemo(
    () => CAPE_PRESETS.find((c) => c.id === activeAccount.capeId) ?? CAPE_PRESETS[0],
    [activeAccount.capeId],
  );

  const effectiveEstimatedFps = useMemo(() => {
    let fps = selectedProfile.estimatedFps;
    const enabledShader = addons.find((a) => a.category === 'shader' && a.installed && a.enabled);
    if (enabledShader) {
      fps *= enabledShader.fpsImpact === 'High' ? 0.58 : 0.78;
    }
    const sodiumOn = addons.some((a) => a.id === 'sodium' && a.installed && a.enabled);
    if (selectedProfile.loader !== 'Vanilla' && !sodiumOn) fps *= 0.68;
    if (settings.aikarFlags) fps *= 1.09;
    if (settings.ramGb >= 14) fps *= 0.94;
    if (settings.ramGb <= 2) fps *= 0.85;
    return Math.round(fps);
  }, [selectedProfile, addons, settings.aikarFlags, settings.ramGb]);

  // Running telemetry loop
  useEffect(() => {
    if (launch.phase !== 'running') return;
    const id = window.setInterval(() => {
      setLaunch((prev) => {
        if (prev.phase !== 'running') return prev;
        const base = effectiveEstimatedFps;
        const nextFps = Math.max(45, Math.round(base + (Math.random() - 0.48) * base * 0.1));
        const maxRam = settings.ramGb;
        const ramTarget = Math.min(maxRam * 0.78, Math.max(1.8, maxRam * 0.56 + (Math.random() - 0.5) * 0.6));
        return {
          ...prev,
          elapsedSeconds: prev.elapsedSeconds + 1,
          fpsHistory: [...prev.fpsHistory.slice(-23), nextFps],
          liveRamUsedGb: Number(ramTarget.toFixed(1)),
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [launch.phase, effectiveEstimatedFps, settings.ramGb]);

  useEffect(() => {
    return () => {
      launchTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const selectProfile = useCallback(
    (id: string) => {
      const target = profiles.find((p) => p.id === id);
      if (!target) return;
      setSelectedProfileId(id);
      setSettings((s) => ({ ...s, ramGb: target.ramGb }));
    },
    [profiles],
  );

  const openInstanceDir = useCallback(
    async (profileId: string, subfolder?: string) => {
      if (isNative) {
        try {
          const openedPath = await nativeOpenInstanceFolder(profileId, settings.gameDir, subfolder);
          pushToast('Opened in file manager', openedPath ?? undefined, 'info');
          appendLog('INFO', 'xdg-open', `Opened directory: ${openedPath}`);
        } catch (err) {
          pushToast('Failed to open folder', String(err), 'warn');
          appendLog('WARN', 'xdg-open', String(err));
        }
      } else {
        pushToast(
          'Web Preview Mode',
          `Native xdg-open target: ${settings.gameDir}/${profileId}${subfolder ? `/${subfolder}` : ''}`,
          'info',
        );
      }
    },
    [isNative, settings.gameDir, pushToast, appendLog],
  );

  const createProfile = useCallback(
    (data: Omit<Profile, 'id'>) => {
      const id = `profile-${Date.now()}`;
      const newProfile: Profile = { ...data, id };
      setProfiles((prev) => [newProfile, ...prev]);
      setSelectedProfileId(id);
      if (isNative) {
        nativeEnsureInstanceDir(id, settings.gameDir).catch(() => undefined);
      }
      pushToast('Instance created', `${data.name} (${data.loader} ${data.mcVersion})`);
    },
    [isNative, settings.gameDir, pushToast],
  );

  const updateProfile = useCallback(
    (id: string, patch: Partial<Profile>) => {
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      pushToast('Instance updated', patch.name ? `Saved changes to ${patch.name}` : 'Profile settings saved');
    },
    [pushToast],
  );

  const duplicateProfile = useCallback(
    (id: string) => {
      const src = profiles.find((p) => p.id === id);
      if (!src) return;
      const copy: Profile = {
        ...src,
        id: `profile-${Date.now()}`,
        name: `${src.name} Copy`,
        lastPlayed: 'Just created',
        hoursPlayed: 0,
      };
      setProfiles((prev) => [copy, ...prev]);
      pushToast('Profile duplicated', `Created "${copy.name}"`);
    },
    [profiles, pushToast],
  );

  const deleteProfile = useCallback(
    (id: string) => {
      if (profiles.length <= 1) {
        pushToast('Cannot delete', 'At least one instance must remain.', 'warn');
        return;
      }
      const target = profiles.find((p) => p.id === id);
      const next = profiles.filter((p) => p.id !== id);
      setProfiles(next);
      if (selectedProfileId === id) {
        setSelectedProfileId(next[0].id);
      }
      pushToast('Instance deleted', target ? `Removed ${target.name}` : undefined, 'info');
    },
    [profiles, selectedProfileId, pushToast],
  );

  const installAddonRecord = useCallback(
    async (addon: HubAddon) => {
      const existing = addons.find((a) => a.slug === addon.slug || a.id === addon.id);

      // Removing an already installed addon
      if (existing?.installed) {
        if (isNative && existing.installedFileName) {
          try {
            await nativeRemoveAddonFile(
              selectedProfile.id,
              existing.category,
              existing.installedFileName,
              settings.gameDir,
            );
            appendLog('INFO', 'modrinth', `Deleted ${existing.installedFileName} from instance directory`);
          } catch (err) {
            pushToast('Failed deleting file', String(err), 'warn');
            return;
          }
        }
        setAddons((prev) =>
          prev.map((item) =>
            item.id === existing.id
              ? { ...item, installed: false, enabled: false, installedFileName: undefined }
              : item,
          ),
        );
        pushToast(`Removed ${existing.name}`, 'Uninstalled from active profile', 'info');
        return;
      }

      // Installing an addon — downloads real file into XDG instance folder inside Tauri
      let downloadedFileName: string | undefined;
      let resolvedVersion = addon.version;
      if (isNative && addon.source === 'Modrinth') {
        try {
          appendLog('INFO', 'modrinth', `Downloading ${addon.name} (${addon.slug}) for MC ${selectedProfile.mcVersion}...`);
          const res = await installAddonToInstance({
            slug: addon.slug,
            category: addon.category,
            profileId: selectedProfile.id,
            mcVersion: selectedProfile.mcVersion,
            loader: selectedProfile.loader,
            gameDir: settings.gameDir,
          });
          if (res) {
            downloadedFileName = res.fileName;
            resolvedVersion = res.versionNumber;
            appendLog(
              'OK',
              'modrinth',
              `Saved ${res.fileName} (${Math.round(res.sizeBytes / 1024)} KB) → ${res.filePath}`,
            );
          }
        } catch (err) {
          appendLog('WARN', 'modrinth', `Install failed for ${addon.name}: ${String(err)}`);
          pushToast('Modrinth download failed', String(err), 'warn');
          return;
        }
      }

      setAddons((prev) => {
        const exists = prev.some((a) => a.id === addon.id || a.slug === addon.slug);
        if (exists) {
          return prev.map((item) => {
            if (item.id === addon.id || item.slug === addon.slug) {
              return {
                ...item,
                installed: true,
                enabled: true,
                version: resolvedVersion,
                installedFileName: downloadedFileName,
              };
            }
            if (addon.category === 'shader' && item.category === 'shader') {
              return { ...item, enabled: false };
            }
            return item;
          });
        }
        const nextList = prev.map((item) =>
          addon.category === 'shader' && item.category === 'shader'
            ? { ...item, enabled: false }
            : item,
        );
        return [
          {
            ...addon,
            installed: true,
            enabled: true,
            version: resolvedVersion,
            installedFileName: downloadedFileName,
          },
          ...nextList,
        ];
      });

      pushToast(
        `Installed ${addon.name}`,
        downloadedFileName
          ? `Downloaded ${downloadedFileName}`
          : `${resolvedVersion} ready in Quick Toggle`,
      );
    },
    [addons, isNative, selectedProfile, settings.gameDir, appendLog, pushToast],
  );

  const toggleInstallAddon = useCallback(
    (id: string) => {
      const target = addons.find((a) => a.id === id);
      if (target) {
        void installAddonRecord(target);
      }
    },
    [addons, installAddonRecord],
  );

  const toggleEnableAddon = useCallback((id: string) => {
    setAddons((prev) => {
      const target = prev.find((a) => a.id === id);
      if (!target || !target.installed) return prev;
      const nextEnabled = !target.enabled;
      return prev.map((item) => {
        if (item.id === id) return { ...item, enabled: nextEnabled };
        if (nextEnabled && target.category === 'shader' && item.category === 'shader') {
          return { ...item, enabled: false };
        }
        return item;
      });
    });
  }, []);

  const switchAccount = useCallback(
    (id: string) => {
      const target = accounts.find((a) => a.id === id);
      if (!target) return;
      setActiveAccountId(id);
      appendLog('INFO', 'auth', `Switched active account to ${target.username} (${target.type})`);
      pushToast(`Signed in as ${target.username}`, `${target.type} account active`);
    },
    [accounts, appendLog, pushToast],
  );

  const addOfflineAccount = useCallback(
    (username: string) => {
      const clean = username.trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
      if (!clean) return;
      const newAcc: PlayerAccount = {
        id: `acc-off-${Date.now()}`,
        username: clean,
        type: 'Offline',
        uuid: `00000000-0000-3000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`,
        skinId: 'emerald-ranger',
        capeId: 'emerald-crest',
      };
      setAccounts((prev) => [...prev, newAcc]);
      setActiveAccountId(newAcc.id);
      pushToast('Offline account added', `Welcome, ${clean}!`);
    },
    [pushToast],
  );

  const removeAccount = useCallback(
    (id: string) => {
      if (accounts.length <= 1) return;
      const next = accounts.filter((a) => a.id !== id);
      setAccounts(next);
      if (activeAccountId === id) {
        setActiveAccountId(next[0].id);
      }
      pushToast('Account removed', undefined, 'info');
    },
    [accounts, activeAccountId, pushToast],
  );

  const equipSkin = useCallback(
    (skinId: string, customDataUrl?: string) => {
      setAccounts((prev) =>
        prev.map((a) => (a.id === activeAccountId ? { ...a, skinId, customSkinUrl: customDataUrl } : a)),
      );
      const found = skins.find((s) => s.id === skinId);
      pushToast('Skin equipped', found ? `${found.name} applied to ${activeAccount.username}` : 'Updated avatar');
    },
    [activeAccountId, activeAccount.username, skins, pushToast],
  );

  const equipCape = useCallback(
    (capeId: string) => {
      setAccounts((prev) => prev.map((a) => (a.id === activeAccountId ? { ...a, capeId } : a)));
      const found = CAPE_PRESETS.find((c) => c.id === capeId);
      pushToast('Cape updated', found ? `${found.name} equipped` : 'Cape changed');
    },
    [activeAccountId, pushToast],
  );

  const registerCustomSkin = useCallback(
    (name: string, dataUrl: string, headUrl: string, model: 'classic' | 'slim') => {
      const id = `custom-skin-${Date.now()}`;
      const preset: SkinPreset = {
        id,
        name: name.replace(/\.png$/i, '').slice(0, 20) || 'Custom Skin',
        tag: 'Uploaded',
        model,
        palette: SKIN_PRESETS[0].palette,
        customDataUrl: dataUrl,
      };
      setCustomSkins((prev) => [preset, ...prev]);
      setCustomHeadMap((prev) => ({ ...prev, [id]: headUrl }));
      setAccounts((prev) =>
        prev.map((a) => (a.id === activeAccountId ? { ...a, skinId: id, customSkinUrl: dataUrl } : a)),
      );
      pushToast('Custom skin loaded', `Equipped ${preset.name} (${model})`);
    },
    [activeAccountId, pushToast],
  );

  const updateTheme = useCallback((patch: Partial<ThemeSettings>) => {
    setTheme((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetTheme = useCallback(() => {
    setTheme(DEFAULT_THEME);
    pushToast('Theme reset', 'Restored Emerald Glassmorphism defaults', 'info');
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<LauncherSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({
      ...DEFAULT_SETTINGS,
      systemRamGb: systemInfo?.totalRamGb ?? DEFAULT_SETTINGS.systemRamGb,
      gameDir: systemInfo?.defaultGameDir ?? DEFAULT_SETTINGS.gameDir,
    });
    pushToast('Settings reset', 'Restored default Java & RAM configuration', 'info');
  }, [systemInfo, pushToast]);

  const startLaunch = useCallback(
    (profileId?: string) => {
      if (launch.phase !== 'idle') return;
      const target = profiles.find((p) => p.id === (profileId ?? selectedProfileId)) ?? selectedProfile;
      setSelectedProfileId(target.id);
      launchTimersRef.current.forEach((t) => window.clearTimeout(t));
      launchTimersRef.current = [];

      // Native Arch Linux Tauri launch pipeline
      if (isNative) {
        const javaToUse = target.javaPath?.trim() || settings.javaPath;
        setConsoleOpen(true);
        setLaunch({
          phase: 'launching',
          progress: 50,
          label: `Spawning ${target.name}...`,
          detail: `Java: ${javaToUse}`,
          profileId: target.id,
          elapsedSeconds: 0,
          fpsHistory: [],
          liveRamUsedGb: 0,
          mode: 'jvm_probe',
          pid: null,
        });

        nativeLaunchInstance({
          profileId: target.id,
          profileName: target.name,
          mcVersion: target.mcVersion,
          loader: target.loader,
          username: activeAccount.username,
          javaPath: javaToUse,
          ramGb: settings.ramGb,
          aikarFlags: settings.aikarFlags,
          customJvmArgs: settings.customJvmArgs,
          gameDir: settings.gameDir,
          customJarPath: target.customJarPath,
          resolutionWidth: settings.resolutionWidth,
          resolutionHeight: settings.resolutionHeight,
          fullscreen: settings.fullscreen,
        })
          .then((resp) => {
            const baseFps = effectiveEstimatedFps;
            setLaunch({
              phase: 'running',
              progress: 100,
              label:
                resp.mode === 'jvm_probe'
                  ? 'JVM Probe Active'
                  : `Minecraft ${target.mcVersion} Running`,
              detail: `PID ${resp.pid} • ${resp.mode}`,
              profileId: target.id,
              elapsedSeconds: 0,
              fpsHistory: [Math.round(baseFps * 0.92), baseFps],
              liveRamUsedGb: Number((settings.ramGb * 0.48).toFixed(1)),
              mode: resp.mode,
              pid: resp.pid,
            });
            setProfiles((prev) =>
              prev.map((p) => (p.id === target.id ? { ...p, lastPlayed: 'Playing now' } : p)),
            );
            pushToast(
              resp.mode === 'jvm_probe' ? 'Running Java JVM probe' : `Launched ${target.name}`,
              resp.mode === 'jvm_probe'
                ? 'Template profile — streaming real JVM stdout/stderr to console'
                : `PID ${resp.pid} active`,
              resp.mode === 'jvm_probe' ? 'info' : 'accent',
            );
          })
          .catch((err) => {
            appendLog('WARN', 'launcher', String(err));
            pushToast('Launch failed', String(err), 'warn');
            setLaunch({
              phase: 'idle',
              progress: 0,
              label: 'Ready',
              detail: '',
              profileId: null,
              elapsedSeconds: 0,
              fpsHistory: [],
              liveRamUsedGb: 0,
              mode: 'jvm_probe',
              pid: null,
            });
          });
        return;
      }

      // Browser preview simulated launch sequence
      const activeShader = addons.find((a) => a.category === 'shader' && a.installed && a.enabled);
      const loaderLabel =
        target.loader === 'Vanilla'
          ? 'vanilla runtime'
          : `${target.loader} loader ${target.loaderVersion}`;

      const stages: Array<{
        delay: number;
        phase: LaunchPhase;
        progress: number;
        label: string;
        detail: string;
        logLevel: LaunchLogLine['level'];
        logThread: string;
        logMsg: string;
      }> = [
        {
          delay: 0,
          phase: 'verifying',
          progress: 14,
          label: 'Verifying assets...',
          detail: 'Checking 2,418 asset objects & SHA-1 integrity',
          logLevel: 'INFO',
          logThread: 'assets',
          logMsg: `Verifying asset index for Minecraft ${target.mcVersion} (${target.name})`,
        },
        {
          delay: 900,
          phase: 'loader',
          progress: 38,
          label: `Loading ${loaderLabel}...`,
          detail: `Preparing ${target.modCount} mods and mixin transformers`,
          logLevel: 'INFO',
          logThread: target.loader.toLowerCase(),
          logMsg: `Bootstrapping ${loaderLabel} on ${settings.javaVersion}`,
        },
        {
          delay: 1950,
          phase: 'allocating',
          progress: 64,
          label: `Allocating ${settings.ramGb}GB RAM...`,
          detail: settings.aikarFlags ? "Applying Aikar's G1GC FPS flags" : 'Using default G1GC heap flags',
          logLevel: 'INFO',
          logThread: 'jvm',
          logMsg: `Spawning JVM heap -Xms${Math.max(2, Math.floor(settings.ramGb * 0.5))}G -Xmx${settings.ramGb}G ${settings.aikarFlags ? '(Aikar optimized)' : ''}`,
        },
        {
          delay: 2950,
          phase: 'shaders',
          progress: 84,
          label: activeShader ? `Linking ${activeShader.name}...` : 'Binding resource packs...',
          detail: `Resolution ${settings.resolutionWidth}×${settings.resolutionHeight}${settings.fullscreen ? ' Fullscreen' : ''}`,
          logLevel: 'INFO',
          logThread: 'iris/render',
          logMsg: activeShader
            ? `Compiled shader pipeline: ${activeShader.name} (${activeShader.version})`
            : 'No external shader pack active; using vanilla pipeline',
        },
        {
          delay: 3900,
          phase: 'launching',
          progress: 96,
          label: `Launching Minecraft ${target.mcVersion}...`,
          detail: `Joining session as ${activeAccount.username}`,
          logLevel: 'OK',
          logThread: 'Render thread',
          logMsg: `OpenGL 4.6 Core ready. Launching Minecraft ${target.mcVersion}!`,
        },
      ];

      stages.forEach((stage) => {
        const timer = window.setTimeout(() => {
          setLaunch({
            phase: stage.phase,
            progress: stage.progress,
            label: stage.label,
            detail: stage.detail,
            profileId: target.id,
            elapsedSeconds: 0,
            fpsHistory: [],
            liveRamUsedGb: 0,
            mode: 'simulated',
            pid: null,
          });
          appendLog(stage.logLevel, stage.logThread, stage.logMsg);
        }, stage.delay);
        launchTimersRef.current.push(timer);
      });

      const finishTimer = window.setTimeout(() => {
        const baseFps = effectiveEstimatedFps;
        setLaunch({
          phase: 'running',
          progress: 100,
          label: `Minecraft ${target.mcVersion} Running`,
          detail: `${target.name} • ${settings.ramGb}GB RAM`,
          profileId: target.id,
          elapsedSeconds: 0,
          fpsHistory: [
            Math.round(baseFps * 0.88),
            Math.round(baseFps * 0.94),
            Math.round(baseFps * 1.01),
            baseFps,
          ],
          liveRamUsedGb: Number((settings.ramGb * 0.52).toFixed(1)),
          mode: 'simulated',
          pid: null,
        });
        setProfiles((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, lastPlayed: 'Playing now' } : p)),
        );
        appendLog('OK', 'Sound engine', `Web preview simulation active — ${target.name}`);
        pushToast(`Launched ${target.name}`, `Simulated session active (build with Tauri on Arch for native launch)`);
      }, 4850);
      launchTimersRef.current.push(finishTimer);
    },
    [
      isNative,
      launch.phase,
      profiles,
      selectedProfileId,
      selectedProfile,
      addons,
      settings,
      activeAccount.username,
      effectiveEstimatedFps,
      appendLog,
      pushToast,
    ],
  );

  const stopLaunch = useCallback(() => {
    launchTimersRef.current.forEach((t) => window.clearTimeout(t));
    launchTimersRef.current = [];
    if (isNative) {
      nativeStopInstance().catch((err) => appendLog('WARN', 'launcher', String(err)));
      return;
    }
    const stoppedProfile = profiles.find((p) => p.id === launch.profileId);
    if (stoppedProfile) {
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === stoppedProfile.id
            ? {
                ...p,
                lastPlayed: 'Just now',
                hoursPlayed: Number((p.hoursPlayed + Math.max(0.1, launch.elapsedSeconds / 3600)).toFixed(1)),
              }
            : p,
        ),
      );
      appendLog('WARN', 'launcher', `Simulated process exited for ${stoppedProfile.name} (code 0)`);
    }
    setLaunch({
      phase: 'idle',
      progress: 0,
      label: 'Ready',
      detail: '',
      profileId: null,
      elapsedSeconds: 0,
      fpsHistory: [],
      liveRamUsedGb: 0,
      mode: 'simulated',
      pid: null,
    });
    pushToast('Instance stopped', 'Game process terminated cleanly (exit code 0)', 'info');
  }, [isNative, profiles, launch.profileId, launch.elapsedSeconds, appendLog, pushToast]);

  const minimizeWindow = useCallback(() => {
    if (isNative) {
      nativeWindowMinimize().catch(() => undefined);
    } else {
      setIsWindowMinimized(true);
    }
  }, [isNative]);

  const toggleMaximizeWindow = useCallback(() => {
    if (isNative) {
      nativeWindowToggleMaximize()
        .then((max) => setIsWindowMaximized(max))
        .catch(() => undefined);
    } else {
      setIsWindowMaximized((v) => !v);
    }
  }, [isNative]);

  const closeWindow = useCallback(() => {
    if (isNative) {
      nativeWindowClose().catch(() => setQuitDialogOpen(true));
    } else {
      setQuitDialogOpen(true);
    }
  }, [isNative]);

  const toggleNativeDecorations = useCallback(
    (enabled: boolean) => {
      setSettings((prev) => ({ ...prev, nativeDecorations: enabled }));
      if (isNative) {
        nativeWindowSetDecorations(enabled).catch((err) =>
          pushToast('Decoration toggle failed', String(err), 'warn'),
        );
      }
    },
    [isNative, pushToast],
  );

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return (
    <LauncherContext.Provider
      value={{
        isNative,
        systemInfo,
        javaRuntimes,
        detectJavaLoading,
        refreshJavaRuntimes,
        activeTab,
        setActiveTab,
        profiles,
        selectedProfileId,
        selectedProfile,
        selectProfile,
        createProfile,
        updateProfile,
        duplicateProfile,
        deleteProfile,
        openInstanceDir,
        addons,
        toggleInstallAddon,
        installAddonRecord,
        toggleEnableAddon,
        accounts,
        activeAccountId,
        activeAccount,
        switchAccount,
        addOfflineAccount,
        removeAccount,
        equipSkin,
        equipCape,
        skins,
        capes: CAPE_PRESETS,
        activeSkin,
        activeCape,
        customHeadMap,
        registerCustomSkin,
        servers,
        activeServerId,
        activeServer,
        setActiveServerId,
        theme,
        activeAccent,
        updateTheme,
        resetTheme,
        settings,
        updateSettings,
        resetSettings,
        effectiveEstimatedFps,
        launch,
        logs,
        consoleOpen,
        setConsoleOpen,
        startLaunch,
        stopLaunch,
        clearLogs,
        isWindowMaximized,
        setIsWindowMaximized,
        isWindowMinimized,
        setIsWindowMinimized,
        minimizeWindow,
        toggleMaximizeWindow,
        closeWindow,
        toggleNativeDecorations,
        quitDialogOpen,
        setQuitDialogOpen,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </LauncherContext.Provider>
  );
};

export function useLauncher() {
  const ctx = useContext(LauncherContext);
  if (!ctx) throw new Error('useLauncher must be used inside LauncherProvider');
  return ctx;
}
