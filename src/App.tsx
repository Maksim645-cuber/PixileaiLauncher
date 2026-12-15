import React, { useState } from 'react';
import { LauncherProvider, useLauncher } from './context/LauncherContext';
import { BackgroundLayer } from './components/BackgroundLayer';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { LaunchConsole } from './components/LaunchConsole';
import { ToastContainer } from './components/ToastContainer';
import { AddAccountModal, ProfileModal, QuitDialog } from './components/Modals';
import { PlayView } from './views/PlayView';
import { ProfilesView } from './views/ProfilesView';
import { SkinsView } from './views/SkinsView';
import { HubView } from './views/HubView';
import { ThemeView } from './views/ThemeView';
import { SettingsView } from './views/SettingsView';
import type { Profile } from './types/launcher';

const LauncherShell: React.FC = () => {
  const {
    activeTab,
    isWindowMaximized,
    isWindowMinimized,
    setIsWindowMinimized,
    selectedProfile,
  } = useLauncher();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [addAccountOpen, setAddAccountOpen] = useState(false);

  const openCreateProfile = () => {
    setEditingProfile(null);
    setProfileModalOpen(true);
  };

  const openEditProfile = (profile: Profile) => {
    setEditingProfile(profile);
    setProfileModalOpen(true);
  };

  return (
    <div
      className={`relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#06080C] transition-all duration-300 ${
        isWindowMaximized ? 'p-0' : 'p-4 sm:p-7'
      }`}
    >
      {/* Subtle OS desktop backdrop when un-maximized */}
      {!isWindowMaximized && (
        <div
          className="pointer-events-none absolute inset-0 opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgb(var(--accent-rgb) / 0.25), transparent 55%), radial-gradient(circle at 80% 80%, #1e293b, transparent 60%)',
          }}
        />
      )}

      {/* Minimized Taskbar Dock Pill */}
      {isWindowMinimized ? (
        <div className="view-enter relative z-50 flex flex-col items-center gap-4 text-center">
          <p className="text-xs font-medium tracking-wider text-slate-500 uppercase">
            Launcher minimized to dock
          </p>
          <button
            type="button"
            onClick={() => setIsWindowMinimized(false)}
            className="accent-glow flex items-center gap-3 rounded-full border border-white/15 bg-[#0D121B]/95 px-6 py-3 text-sm font-bold text-white backdrop-blur-xl transition hover:scale-105"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full"
              style={{ backgroundColor: 'rgb(var(--accent-rgb))' }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#07110D]" fill="currentColor">
                <path d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.5 8 12 11.7 5.5 8 12 4.3zM5 9.8l6 3.4v6.3l-6-3.3V9.8zm8 9.7v-6.3l6-3.4v6.4l-6 3.3z" />
              </svg>
            </span>
            Restore Pixileai Launcher
            <span className="font-mono text-xs text-slate-400">({selectedProfile.name})</span>
          </button>
        </div>
      ) : (
        /* Main Electron/Tauri Desktop Client Window */
        <div
          className={`cyber-scanlines relative flex h-full w-full flex-col overflow-hidden bg-[#0B0E14] transition-all duration-300 ${
            isWindowMaximized
              ? 'rounded-none border-0'
              : 'max-h-[880px] max-w-[1440px] rounded-2xl border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.8)]'
          }`}
        >
          {/* Crossfading Shader Wallpapers + Scrim + Animated Particles */}
          <BackgroundLayer />

          {/* Desktop Top Bar */}
          <TitleBar onOpenAddAccount={() => setAddAccountOpen(true)} />

          {/* Body Workspace */}
          <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
            <Sidebar />

            <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
              <div className="relative min-h-0 flex-1 overflow-hidden">
                {activeTab === 'play' && <PlayView />}
                {activeTab === 'profiles' && (
                  <ProfilesView onCreate={openCreateProfile} onEdit={openEditProfile} />
                )}
                {activeTab === 'skins' && <SkinsView />}
                {activeTab === 'hub' && <HubView />}
                {activeTab === 'theme' && <ThemeView />}
                {activeTab === 'settings' && <SettingsView />}
              </div>

              {/* Collapsible Real-Time Launch Console */}
              <LaunchConsole />
            </main>
          </div>
        </div>
      )}

      {/* Modals & Toasts */}
      <ProfileModal
        open={profileModalOpen}
        editing={editingProfile}
        onClose={() => setProfileModalOpen(false)}
      />
      <AddAccountModal open={addAccountOpen} onClose={() => setAddAccountOpen(false)} />
      <QuitDialog />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <LauncherProvider>
      <LauncherShell />
    </LauncherProvider>
  );
}
