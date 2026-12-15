# WalletApp (Android - Kotlin + Jetpack Compose)

Offline-first Android wallet app (`minSdk 29`, `targetSdk 35`) structured around `WalletRepository` (`LocalWalletRepository`).

- App name placeholder: `app/src/main/res/values/strings.xml` (`app_name`)
- Bootstrap admin licence key: `ADMIN-0001` (`BOOTSTRAP_ADMIN_KEY` in `Models.kt`)
- Icons: `app/src/main/res/drawable/` contains 117 custom vector drawables matching `ICON_LIST_a924c0f6.md` and the reference screenshots
- Telegram licence bot: `telegram_bot/bot.py` issues & validates signed `TG1-...` tokens with expiry dates
- Next AI handoff guide: `HANDOFF_FOR_NEXT_AI.md`

## Build & Sign on Linux

Ensure Android SDK (API 35) and JDK 17 are installed (`ANDROID_HOME` set).

1. Build debug APK:
   ```bash
   cd WalletApp
   gradle assembleDebug
   ```
   (Or run `./gradlew assembleDebug` if you generate the Gradle wrapper jar via `gradle wrapper`.)

2. Build & sign release APK:
   ```bash
   gradle assembleRelease
   keytool -genkey -v -keystore release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias wallet
   apksigner sign --ks release.jks --out WalletApp-release-signed.apk app/build/outputs/apk/release/app-release-unsigned.apk
   ```
