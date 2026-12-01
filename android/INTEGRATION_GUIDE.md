# VERSIONORE — Native NDK RIFE & Cloud GPU Integration Guide

This document explains how to wire genuine AI frame interpolation (MEMC) into `com.versionore.player` after opening the project in Android Studio.

## 1. Offline RIFE / ONNX Runtime Native Integration

`OfflineInterpolationEngine.kt` checks for `ai.onnxruntime.OrtEnvironment` and a downloaded `.onnx` model in `filesDir/rife_models/`.

### Step A: Enable ONNX Runtime in `app/build.gradle.kts`
Uncomment:
```kotlin
implementation("com.microsoft.onnxruntime:onnxruntime-android:1.20.0")
```

### Step B: Media3 VideoFrameProcessor / OpenGL Texture Hook
To interpolate decoded video frames in real time at 60–120 FPS without CPU `Bitmap` copies:
1. Implement a custom Media3 `GlEffect` / `GlShaderProgram` (`androidx.media3.effect.GlShaderProgram`).
2. Inside `queueInputFrame()`, hold the previous `GlTextureInfo` (`frameA`) and current `GlTextureInfo` (`frameB`).
3. Bind both textures to an NDK JNI bridge (`libversionore_rife.so`) backed by **ONNX Runtime NNAPI / Vulkan Execution Provider** or **ncnn-vulkan RIFE**.
4. Render the synthesized intermediate frame at `timestep = 0.5f` (for 2x) or `0.25f/0.5f/0.75f` (for 4x) onto the output `Surface` with presentation timestamps adjusted accordingly.
5. On `InterpolationFrameResult.SceneCutDetected`, bypass synthesis and emit `frameA` / `frameB` directly to prevent ghosting.

## 2. Online Cloud GPU Backend Contract

`OnlineInterpolationEngine.kt` never embeds API keys in the APK. Configure your HTTPS server endpoint in **Motion AI Settings** and supply an ephemeral Bearer token from your auth session:

- `GET /health` → Returns `200 OK` when GPU workers are available.
- `POST /v1/rife/interpolate` → Multipart form (`frame_a`, `frame_b`, `timestep`, `strength`, `scene_cut`):
  - Returns `200 OK` with encoded frame bytes (`image/jpeg` or raw tensor stream).
  - Returns `204 No Content` when scene-change detection aborts interpolation across a hard cut.

## 3. Android TV / Google TV Verification

- `AndroidManifest.xml` declares `android.software.leanback` (`required="false"`), `android.hardware.touchscreen` (`required="false"`), `LEANBACK_LAUNCHER`, and `@drawable/tv_banner`.
- Test on an **Android TV (1080p / 4K)** AVD in Android Studio and verify D-pad `DPAD_UP/DOWN/LEFT/RIGHT/CENTER` and `BACK` navigation across `TvHomeScreen` and `PlayerScreen`.
