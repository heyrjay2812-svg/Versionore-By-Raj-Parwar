# VERSIONORE — AI Cinema Video Player (`com.versionore.player`)

**Tagline:** `EXPERIENCE EVERY FRAME.`

Native Android (Smartphone, Tablet, and Android TV / Google TV) cinema video player built with Kotlin, Jetpack Compose, Material 3, AndroidX Media3 ExoPlayer, Room, DataStore, and WorkManager.

## Package Structure

- `data/local/db/` — Room database (`VersionoreDatabase`), entities (`VideoItemEntity`, `PlaybackHistoryEntity`, `InterpolationModelEntity`), and DAOs.
- `data/preferences/` — Jetpack DataStore (`UserPreferencesRepository`) for Playback, AI Motion, Appearance, and persisted SAF folder URIs.
- `data/repository/` — `VideoLibraryRepository` & WorkManager `ThumbnailWorker` supporting MediaStore scanning and Storage Access Framework (`ACTION_OPEN_DOCUMENT_TREE` / `ACTION_OPEN_DOCUMENT`).
- `metadata/` — `MediaMetadataDetector` inspecting real `Tracks`, `MediaExtractor`, `MediaCodecList`, `Display.HdrCapabilities`, and `AudioManager` HDMI/eARC passthrough encodings. **Never guesses Dolby Atmos, DTS, or HDR from filenames.**
- `playback/` — `ExoPlayerEngine` & `VersionorePlaybackService` (`MediaSessionService`) with hardware/software decoder selection, SRT/ASS/SSA/VTT external subtitles, 0.25x–2.0x speed, Auto Frame Rate matching (`preferredDisplayModeId`), and PiP.
- `motion/` — `FrameInterpolationEngine` abstraction with `OnlineInterpolationEngine`, `OfflineInterpolationEngine`, `ModelDownloadWorker`, and `MotionEngineCoordinator`. Strictly reports unavailability rather than duplicating frames or faking FPS labels.
- `ui/` — AMOLED dark theme (`Theme.kt`), `VersionoreLogoMark`, `RightTopCodecOverlay` (5-second auto-hide + detailed sheet), `LibraryScreen`, `PlayerScreen`, `MotionSettingsScreen`, `SettingsScreen`, and 10-foot D-pad `TvHomeScreen`.

## Opening in Android Studio

1. Export or copy the `/android` directory.
2. Open `/android` in **Android Studio Ladybug (2024.2+)** or newer with JDK 17.
3. Sync Gradle (`compileSdk = 35`, `minSdk = 26`).
4. Run on a physical Android phone, tablet, or Android TV / Google TV emulator (`LEANBACK_LAUNCHER`).

See `INTEGRATION_GUIDE.md` for native NDK RIFE/ONNX Runtime C++ surface hooks and Cloud GPU server contract details.
