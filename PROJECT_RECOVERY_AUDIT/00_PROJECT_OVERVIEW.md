# 00 — Project Overview & Recovered Architecture

## 1. Critical Finding: What This Repository Actually Is

Inspection of the provided repository (`https://github.com/virtualsagar01/mockapp/tree/main`) establishes that it is **not** a web mockup or a partial AI-generated frontend prototype. Rather, it is an **apktool-decompiled Android APK** of the production **eSewa** Android application:

- **Application ID / Package**: `com.f1soft.esewa`
- **Version Metadata (`apktool.yml`)**: `apkFileName: esewa_merged.apk`, `versionCode: '628'`, `versionName: 4.9.1.5`, decompiled with `apktool` `2.7.0-dirty`
- **Local Project Artifact**: `esewa_src.geany` (Geany editor project file pointing to `/home/rootkesh/Esewa/esewa_src/`)
- **Android Manifest Scope (`AndroidManifest.xml`)**:
  - `compileSdkVersion="37"`
  - **569** `<activity>` declarations (entry launcher: `com.f1soft.esewa.activity.splash.ui.SplashScreenActivity`)
  - **23** `<service>` declarations (Firebase Messaging, 4 Calendar AppWidget services, `HCECardService` NFC, CameraX metadata, MLKit discovery, Paho `MqttService`, Geolocator, WorkManager, Room)
  - **25** `<receiver>` declarations (AppWidgets for balance, online search, calendar; Plotline; Boot/Alarm receivers; WorkManager; Firebase; Facebook)
  - **13** `<provider>` declarations (`EsewaFileProvider`, `BusSewaInitProvider`, `ImagePickerFileProvider`, `ChuckerFileProvider`, `MlKitInitProvider`, etc.)

> **Workspace Context Note**: The active AI Studio workspace (`/src/App.tsx`, `package.json`, etc.) currently holds only an empty React + Vite starter template. All findings in this `PROJECT_RECOVERY_AUDIT/` suite are derived directly from the complete read-only forensic audit of the repository at `https://github.com/virtualsagar01/mockapp/tree/main`.

---

## 2. Actual Technology Stack

| Layer | Technologies Discovered | Evidence in Repository |
|---|---|---|
| **Client Platform** | Native Android (Java + Kotlin) + Multi-DEX | 9 Dalvik smali DEX directories (`smali` through `smali_classes9`), `kotlin/` metadata |
| **UI Toolkits** | Android XML ViewBinding + Material 3 + UIKit (`com.esewa.uikit`) + **Jetpack Compose** (659 Compose smali files) + **Embedded Flutter** (Lifestyle & Fonepoints SDKs) + WebView mini-apps | `res/layout/` (1,540 XML files), `BaseAppButtonKt*.smali`, `com/diyalotech/kmpbussewasdk/`, `com/esewa/serviceprovider/flutter/sdk/`, `assets/flutter_assets/` |
| **Dependency Injection** | **Koin** (`org.koin.*`) + **Dagger** (`dagger/`) | `NetworkModuleKt.smali`, `HomeScreenModule.smali`, `BankTransferModule.smali`, `smali_classes5/dagger/` |
| **Networking** | **Retrofit 2** + **OkHttp 3** + **Volley** (legacy & hybrid) + **MQTT** (`org.eclipse.paho`, `com.hivemq`) + **Chucker** HTTP Inspector | `smali_classes4/.../refactor/network/`, `smali_classes4/.../resource/volley/`, `APIFilter.smali`, `ChuckerUtil.smali`, `MqttServiceImpl.smali` |
| **Local Persistence** | **Android Room (SQLite)** + `SharedPreferences` / encrypted key storage + **Isar** (Flutter native DB) | `AppDatabase.smali` (9 DAOs), `UserPrefsDatabase.smali` (3 DAOs), `ProfileDatabase`, `SecureStorageHelper.smali`, `lib/arm64-v8a/libisar.so` |
| **Camera / Vision / ML** | **AndroidX CameraX** + **Google MLKit Barcode & Face Detection** + **ZXing** (QR encoding) + **PDFium** | `QRCodeScannerActivity.smali`, `assets/mlkit_barcode_models/`, `assets/models_bundled/`, `libbarhopper_v3.so`, `libface_detector_v2_jni.so`, `libpdfium*.so` |
| **Animations** | **Lottie Android** (`com.airbnb.lottie`) + Android XML Tween/ObjectAnimator + Skydoves Balloon + Plotline | 29 Lottie files in `assets/lottie/` & `res/raw/`, 83 `res/anim/`, 41 `res/animator/`, 151 smali files referencing Lottie |
| **NFC / Offline Payments** | Android HCE (`HostApduService`) + TOTP Offline QR | `com.fonepay.offlinepayment.sdk.service.HCECardService`, `TotpGenerator.smali`, `res/xml/apdu_service.xml` |
| **Analytics & Engagement** | Firebase Analytics / Crashlytics / Messaging, Facebook SDK, Plotline Insights (`so.plotline.insights`) | `AndroidManifest.xml`, `so/plotline/insights/`, `res/raw/firebase_*.xml` |

---

## 3. High-Level Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        eSewa Android Client (v4.9.1.5)                     │
│                                                                            │
│  ┌──────────────────────┐   ┌───────────────────────┐   ┌───────────────┐  │
│  │ Legacy GPRS / SMS    │   │ Refactored MVVM + UIKit│   │ Feature SDKs  │  │
│  │ (user.gprs / sms)    │   │ (refactor.mf / mi /   │   │ - PayCircle   │  │
│  │ - Volley / APIFilter │   │  commons + Compose)   │   │ - Merchant    │  │
│  │ - SMS Shortcodes     │   │ - Retrofit + Coroutines│  │ - IntlAirlines│  │
│  └──────────┬───────────┘   └───────────┬───────────┘   │ - BusSewa KMP │  │
│             │                           │               │ - Flutter SDK │  │
│             └─────────────┬─────────────┘               │ - Fonepay HCE │  │
│                           ▼                             └───────┬───────┘  │
│  ┌──────────────────────────────────────────────────────────────┴───────┐  │
│  │            Shared Network, Security & Persistence Core               │  │
│  │  BaseUrlProvider  |  SessionManager / JWE / RSA  |  ChuckerUtil      │  │
│  │  Room (AppDatabase, UserPrefsDatabase)  |  MqttService (Live UI)     │  │
│  └──────────────────────────────────┬───────────────────────────────────┘  │
└─────────────────────────────────────┼──────────────────────────────────────┘
                                      ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                   External eSewa / Fonepay Backend Gateways                │
│  gateway.esewa.com.np  |  auth-gw.esewa.com.np  |  user-gw.esewa.com.np    │
│  merchant-gw.esewa.com.np  |  mf-gw.esewa.com.np  |  eva-gw.esewa.com.np   │
│  ruts-gw.esewa.com.np  |  pnr-gw.esewa.com.np  |  cdn.esewa.com.np         │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Top-Level Directory Structure & Inspection Coverage

| Path | Role & Contents | Inspection Status |
|---|---|---|
| `AndroidManifest.xml` | App permissions, 569 activities, 23 services, 25 receivers, 13 providers | Fully inspected |
| `apktool.yml` | APK metadata (`versionCode: 628`, `versionName: 4.9.1.5`), compression rules | Fully inspected |
| `esewa_src.geany` | Local Geany IDE configuration referencing `/home/rootkesh/Esewa/esewa_src/` | Fully inspected |
| `.gitattributes` | Tracks `lib/arm64-v8a/libflutter.so` via Git LFS | Fully inspected |
| `assets/` | `landingpage/*.json`, `khanepani/*.json`, `nea/counters.json`, `lottie/`, `mlkit_barcode_models/`, `models_bundled/`, `webview_form/`, `flutter_assets/` | Inspected (JSONs, manifests, env keys checked; secrets redacted; `.tflite`/`.pb` ML models noted as binary) |
| `lib/arm64-v8a/` | 11 native `.so` binaries (`libapp.so` 14.5MB, `libbarhopper_v3.so`, `libface_detector_v2_jni.so`, `libisar.so`, `libpdfium*.so`, etc.) + `libflutter.so` (134-byte Git LFS pointer) | Filenames/sizes & LFS pointer verified; AOT binary `libapp.so` cannot be decompiled to Dart source here |
| `res/` | 1,540 layouts, 1,861+ drawables, 83 `anim/`, 41 `animator/`, 9 `navigation/`, 13 `menu/`, 9 `raw/`, 5 `font/`, `values*/` | Indexed & key layouts/animations/colors/navigation graphs inspected |
| `smali/` .. `smali_classes9/` | 9 Dalvik bytecode DEX trees covering `com.f1soft.esewa.*`, `com.esewa.*`, `com.fonepay.*`, `com.diyalotech.*`, and R8-minified library/app classes | Indexed all packages; deep-inspected all core feature modules, API services, DBs, and UI controllers |
| `kotlin/`, `META-INF/`, `original/`, `unknown/` | Kotlin module metadata, APK signatures, original manifest/assets, proto/properties | Enumerated & verified |

---

## 5. Inspectability Boundaries & Limitations

1. **Git LFS Binary Missing (`lib/arm64-v8a/libflutter.so`)**: Stored as a 134-byte Git LFS pointer (`size 150563432`) rather than the raw shared library binary.
2. **Flutter AOT Compiled Snapshot (`lib/arm64-v8a/libapp.so`)**: Contains compiled ARM64 machine code for the embedded Flutter Lifestyle & Fonepoints SDKs; original Dart source files are not present in an APK decompilation.
3. **R8 / ProGuard Obfuscation**: Third-party libraries and some helper lambdas/classes in root `smali/`..`smali_classes9/` use minified names (`a00.smali`, `a.smali`, etc.), whereas domain classes (`Activity`, `ViewModel`, `Repository`, `ApiService`, `Entity`, `DAO`) retain full package paths and method signatures.
4. **Backend Source Code**: Not present in this repository; all backend endpoints and payloads are documented strictly from client-side Retrofit interfaces, `APIFilter.smali`, `BaseUrlProvider.smali`, and DTOs.
