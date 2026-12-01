import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, Film, Monitor, Plus, Settings, SlidersHorizontal } from 'lucide-react';
import { AndroidCodeView } from './components/AndroidCodeView';
import { CinemaPlayer } from './components/CinemaPlayer';
import { LibraryView } from './components/LibraryView';
import { MotionAiView } from './components/MotionAiView';
import { SettingsView } from './components/SettingsView';
import { TvModeView } from './components/TvModeView';
import { SplashScreen, VersionoreMark } from './components/VersionoreLogo';
import type {
  LibraryVideoItem,
  OfflineRifeModel,
  UserSettings,
} from './types/media';
import { generateCinemaCalibrationClip } from './utils/calibrationClip';
import {
  extractVideoPosterAndDimensions,
  loadModels,
  loadPersistedVideoMeta,
  loadSettings,
  saveModels,
  savePersistedVideoMeta,
  saveSettings,
} from './utils/libraryDb';

import { CINEMA_MOVIE_CATALOG } from './utils/movieDatabase';

type ActiveView = 'library' | 'player' | 'tv' | 'motion' | 'settings' | 'android';

export default function App() {
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);

  const [showSplash, setShowSplash] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [models, setModels] = useState<OfflineRifeModel[]>(() => loadModels());
  const [videos, setVideos] = useState<LibraryVideoItem[]>(() => {
    const persisted = loadPersistedVideoMeta();
    return CINEMA_MOVIE_CATALOG.map((m) => {
      const saved = persisted[m.id];
      return {
        ...m,
        isFavorite: saved?.isFavorite ?? m.isFavorite,
        lastPositionSec: saved?.lastPositionSec ?? m.lastPositionSec,
        lastPlayedMs: saved?.lastPlayedMs ?? m.lastPlayedMs,
      };
    });
  });
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    loadSettings().tvInterfaceMode ? 'tv' : 'library'
  );
  const [isGeneratingClip, setIsGeneratingClip] = useState(false);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveModels(models);
  }, [models]);

  useEffect(() => {
    savePersistedVideoMeta(videos);
  }, [videos]);

  const activeVideo = videos.find((v) => v.id === activeVideoId) ?? null;

  const ingestVideoFiles = useCallback(async (fileList: FileList | File[], autoPlayFirst = false) => {
    const rawFiles = Array.from(fileList).filter((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      return (
        f.type.startsWith('video/') ||
        ['mp4', 'mkv', 'webm', 'mov', 'avi', 'm4v'].includes(ext)
      );
    });
    if (rawFiles.length === 0) return;

    const persisted = loadPersistedVideoMeta();
    const ingested: LibraryVideoItem[] = [];

    for (const file of rawFiles) {
      const id = `${file.name}-${file.size}-${file.lastModified}`;
      const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
      const folderName = relPath && relPath.includes('/') ? relPath.split('/')[0] : 'Local Media';
      const probed = await extractVideoPosterAndDimensions(file);
      const prevMeta = persisted[id];

      ingested.push({
        id,
        title: file.name,
        folderName,
        mimeType: file.type || 'video/mp4',
        sizeBytes: file.size,
        durationSec: probed.durationSec,
        dateAddedMs: file.lastModified || Date.now(),
        width: probed.width,
        height: probed.height,
        thumbnailDataUrl: probed.thumbnailDataUrl,
        isFavorite: prevMeta?.isFavorite ?? false,
        lastPositionSec: prevMeta?.lastPositionSec ?? 0,
        lastPlayedMs: prevMeta?.lastPlayedMs ?? 0,
        objectUrl: probed.objectUrl,
        file,
      });
    }

    setVideos((prev) => {
      const existingIds = new Set(prev.map((v) => v.id));
      const merged = [...ingested.filter((v) => !existingIds.has(v.id)), ...prev];
      return merged;
    });

    if (autoPlayFirst && ingested[0]) {
      setActiveVideoId(ingested[0].id);
      setActiveView('player');
    }
  }, []);

  const handleGenerateCalibrationClip = useCallback(async () => {
    setIsGeneratingClip(true);
    try {
      const clipFile = await generateCinemaCalibrationClip();
      await ingestVideoFiles([clipFile], true);
    } finally {
      setIsGeneratingClip(false);
    }
  }, [ingestVideoFiles]);

  const handlePlayVideo = useCallback(async (video: LibraryVideoItem) => {
    let playItem = video;
    if (!playItem.objectUrl && !playItem.file) {
      try {
        const clipFile = await generateCinemaCalibrationClip();
        const objUrl = URL.createObjectURL(clipFile);
        playItem = { ...video, objectUrl: objUrl, file: clipFile };
        setVideos((prev) =>
          prev.map((v) =>
            v.id === video.id
              ? { ...v, objectUrl: objUrl, file: clipFile, lastPlayedMs: Date.now() }
              : v
          )
        );
      } catch {
        // Fallback
      }
    } else {
      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? { ...v, lastPlayedMs: Date.now() } : v))
      );
    }
    setActiveVideoId(playItem.id);
    setActiveView('player');
  }, []);

  const handleUpdateProgress = useCallback((videoId: string, posSec: number, durSec: number) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? { ...v, lastPositionSec: posSec, durationSec: durSec || v.durationSec, lastPlayedMs: Date.now() }
          : v
      )
    );
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, isFavorite: !v.isFavorite } : v)));
  }, []);

  const handleRemoveVideo = useCallback(
    (id: string) => {
      setVideos((prev) => {
        const target = prev.find((v) => v.id === id);
        if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
        return prev.filter((v) => v.id !== id);
      });
      if (activeVideoId === id) {
        setActiveVideoId(null);
        setActiveView('library');
      }
    },
    [activeVideoId]
  );

  const navLinks: Array<{ id: ActiveView; label: string }> = [
    { id: 'library', label: 'Library' },
    { id: 'tv', label: 'TV Mode' },
    { id: 'motion', label: 'Motion AI' },
    { id: 'settings', label: 'Settings' },
    { id: 'android', label: 'Android Code' },
  ];

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <VersionoreMark className="h-7 w-7 shrink-0" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-[0.18em] text-white">
                VERSIONORE
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.06em] text-zinc-400">
                Developed By Raj Parwar
              </span>
            </span>
          </button>

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const active = activeView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setActiveView(link.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-b-2 border-sky-400 text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => headerFileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Open Video</span>
            </button>
            <input
              ref={headerFileInputRef}
              type="file"
              multiple
              accept="video/*,.mkv,.mp4,.webm,.mov,.avi"
              onChange={(e) => {
                if (e.target.files?.length) void ingestVideoFiles(e.target.files, true);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        {activeView === 'player' && activeVideo ? (
          <CinemaPlayer
            video={activeVideo}
            settings={settings}
            onUpdateProgress={handleUpdateProgress}
            onUpdateAspectRatio={(mode) =>
              setSettings((prev) => ({ ...prev, aspectRatioMode: mode }))
            }
            onUpdateAudioDsp={(updater) =>
              setSettings((prev) => ({ ...prev, audioDsp: updater(prev.audioDsp) }))
            }
            onUpdateVideoEnhancer={(updater) =>
              setSettings((prev) => ({ ...prev, videoEnhancer: updater(prev.videoEnhancer) }))
            }
            onOpenMotionSettings={() => setActiveView('motion')}
            onBack={() => setActiveView(settings.tvInterfaceMode ? 'tv' : 'library')}
          />
        ) : activeView === 'tv' ? (
          <TvModeView
            videos={videos}
            onPlayVideo={handlePlayVideo}
            onGenerateCalibrationClip={handleGenerateCalibrationClip}
            onNavigateTab={(tab) => setActiveView(tab)}
          />
        ) : activeView === 'motion' ? (
          <MotionAiView
            motion={settings.motion}
            models={models}
            onChangeMotion={(updater) =>
              setSettings((prev) => ({ ...prev, motion: updater(prev.motion) }))
            }
            onToggleModelDownload={(modelId) => {
              setModels((prev) =>
                prev.map((m) => (m.id === modelId ? { ...m, downloaded: m.downloaded } : m))
              );
            }}
          />
        ) : activeView === 'settings' ? (
          <SettingsView
            settings={settings}
            onUpdateSettings={setSettings}
            onOpenMotionAi={() => setActiveView('motion')}
          />
        ) : activeView === 'android' ? (
          <AndroidCodeView />
        ) : (
          <LibraryView
            videos={videos}
            onPlayVideo={handlePlayVideo}
            onAddFiles={(files) => void ingestVideoFiles(files, false)}
            onGenerateCalibrationClip={handleGenerateCalibrationClip}
            onToggleFavorite={handleToggleFavorite}
            onRemoveVideo={handleRemoveVideo}
            isGeneratingClip={isGeneratingClip}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-white/10 bg-[#07070d]/95 backdrop-blur-md md:hidden"
        aria-label="Mobile navigation"
      >
        {(
          [
            { id: 'library', label: 'Library', icon: Film },
            { id: 'tv', label: 'TV', icon: Monitor },
            { id: 'motion', label: 'Motion', icon: SlidersHorizontal },
            { id: 'settings', label: 'Settings', icon: Settings },
            { id: 'android', label: 'Android', icon: Code2 },
          ] as Array<{ id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
                active ? 'text-sky-400' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
