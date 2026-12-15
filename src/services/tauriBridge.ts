import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type { JavaRuntime, SystemInfo } from '../types/launcher';

export interface InstanceDirInfo {
  profileId: string;
  path: string;
  modsDir: string;
  shaderpacksDir: string;
  resourcepacksDir: string;
  hasClientJar: boolean;
  hasLaunchScript: boolean;
}

export interface InstalledFileEntry {
  fileName: string;
  category: string;
  sizeBytes: number;
  path: string;
}

export interface LaunchRequestPayload {
  profileId: string;
  profileName: string;
  mcVersion: string;
  loader: string;
  username: string;
  javaPath: string;
  ramGb: number;
  aikarFlags: boolean;
  customJvmArgs: string;
  gameDir?: string;
  customJarPath?: string;
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
}

export interface LaunchResponsePayload {
  pid: number;
  mode: 'game' | 'script' | 'jvm_probe';
  instanceDir: string;
  javaBinary: string;
  commandPreview: string;
}

export interface NativeLogEvent {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'OK';
  thread: string;
  message: string;
}

export interface NativeExitEvent {
  profileId: string;
  pid: number;
  exitCode: number | null;
  mode: string;
}

export interface NativeModrinthProject {
  projectId: string;
  slug: string;
  title: string;
  author: string;
  description: string;
  category: string;
  downloads: number;
  follows: number;
  latestVersion: string;
  iconUrl?: string | null;
  dateModified: string;
}

export interface InstallAddonResult {
  fileName: string;
  filePath: string;
  versionNumber: string;
  sizeBytes: number;
}

/** Detect whether the frontend is executing inside the native Tauri v2 webview. */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function nativeGetSystemInfo(): Promise<SystemInfo | null> {
  if (!isTauriRuntime()) return null;
  return invoke<SystemInfo>('get_system_info');
}

export async function nativeDetectJavaRuntimes(): Promise<JavaRuntime[]> {
  if (!isTauriRuntime()) return [];
  return invoke<JavaRuntime[]>('detect_java_runtimes');
}

export async function nativeEnsureInstanceDir(
  profileId: string,
  gameDir?: string,
): Promise<InstanceDirInfo | null> {
  if (!isTauriRuntime()) return null;
  return invoke<InstanceDirInfo>('ensure_instance_dir', { profileId, gameDir });
}

export async function nativeListInstanceFiles(
  profileId: string,
  gameDir?: string,
): Promise<InstalledFileEntry[]> {
  if (!isTauriRuntime()) return [];
  return invoke<InstalledFileEntry[]>('list_instance_files', { profileId, gameDir });
}

export async function nativeOpenInstanceFolder(
  profileId: string,
  gameDir?: string,
  subfolder?: string,
): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  return invoke<string>('open_instance_folder', { profileId, gameDir, subfolder });
}

export async function nativeRemoveAddonFile(
  profileId: string,
  category: string,
  fileName: string,
  gameDir?: string,
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke('remove_addon_file', { profileId, category, fileName, gameDir });
}

export async function nativeLaunchInstance(
  req: LaunchRequestPayload,
): Promise<LaunchResponsePayload> {
  return invoke<LaunchResponsePayload>('launch_instance', { req });
}

export async function nativeStopInstance(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke('stop_instance');
}

export async function nativeModrinthSearch(params: {
  query: string;
  category?: string;
  mcVersion?: string;
  limit?: number;
}): Promise<NativeModrinthProject[]> {
  return invoke<NativeModrinthProject[]>('modrinth_search', params);
}

export async function nativeModrinthInstallAddon(params: {
  slug: string;
  category: string;
  profileId: string;
  mcVersion: string;
  loader?: string;
  gameDir?: string;
}): Promise<InstallAddonResult> {
  return invoke<InstallAddonResult>('modrinth_install_addon', params);
}

export async function listenMcLog(
  handler: (event: NativeLogEvent) => void,
): Promise<UnlistenFn | null> {
  if (!isTauriRuntime()) return null;
  return listen<NativeLogEvent>('mc-log', (e) => handler(e.payload));
}

export async function listenMcExit(
  handler: (event: NativeExitEvent) => void,
): Promise<UnlistenFn | null> {
  if (!isTauriRuntime()) return null;
  return listen<NativeExitEvent>('mc-exit', (e) => handler(e.payload));
}

export async function nativeWindowMinimize(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().minimize();
}

export async function nativeWindowToggleMaximize(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  const win = getCurrentWindow();
  await win.toggleMaximize();
  return win.isMaximized();
}

export async function nativeWindowClose(): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().close();
}

export async function nativeWindowSetDecorations(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await getCurrentWindow().setDecorations(enabled);
}
