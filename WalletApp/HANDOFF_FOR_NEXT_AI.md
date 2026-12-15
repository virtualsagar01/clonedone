# Handoff Guide for Next AI / Developer (`WalletApp`)

This document preserves **every requirement, owner decision, design system specification, file map, feature behavior, Telegram bot token protocol, and build constraint** for the **WalletApp** native Android application (`Kotlin` + `Jetpack Compose`, `minSdk 29`, `targetSdk 35`).

---

## 1. Project Identity & Core Constraints

- **Target Platform**: Native Android mobile app (**NOT** a website), built with **Kotlin + Jetpack Compose + Material 3**, `minSdk 29`, `targetSdk 35`, Java/Kotlin toolchain 17.
- **Namespace / Package**: `com.placeholder.wallet` (files live under `WalletApp/app/src/main/java/com/placeholder/wallet/`).
- **Placeholder Brand Rule**: The display brand `"eSewa"` MUST stay strictly in ONE place (`app/src/main/res/values/strings.xml` -> `app_name`). Every Kotlin composable and utility reads `stringResource(R.string.app_name)` so renaming the app requires editing only one XML string. Zero hardcoded `"esewa"` strings exist in `.kt` code.
- **No Decompiled Assets Rule**: All **117 drawables** in `app/src/main/res/drawable/ic_*.xml` are custom hand-crafted Android `<vector>` files matching `ICON_LIST_a924c0f6.md` and the visual style of the 30 reference screenshots.
- **Architecture Separation**: All persistence, auth, balance, transaction, ticket, and licence logic lives behind the `WalletRepository` interface (`Repository.kt`), currently implemented by `LocalWalletRepository` (`SharedPreferences` JSON). Screens NEVER write storage or network code directly.
- **Honest Verification State**: The container where this codebase was authored has **no Android SDK, `gradle`, `kotlinc`, or `adb`**. Code has been statically audited (XML validation across all 117 drawables + manifests + brace/paren balance + route/icon coverage), **not compiled or executed on an Android emulator/device yet**.

---

## 2. Exact Design System (Sampled from the 30 Labeled Screenshots)

### Palette (`Theme.kt` -> `Pal`)
| Token | Hex | Usage |
|---|---|---|
| `Bg` | `#060A0D` | Main dark window & screen background |
| `Header` | `#141C24` | Top bar, Home overlapping header, Statement/Send/Load header backdrop |
| `Card` | `#1B242B` | Primary rounded surface panels (`14.dp` corner radius) & BottomBar |
| `Card2` | `#232A30` | Nested containers, BalanceCard, text fields, keypad buttons |
| `Ghost` | `#424B52` | Secondary pill/block buttons (`CLEAR`, `FINISH`, etc.) |
| `Ink` | `#E6ECEF` | Primary readable light text |
| `Muted` | `#989DA2` | Captions, labels, inactive nav tabs |
| `Green` | `#73D358` | Primary brand accent, active borders, active CTAs (**white text on green**) |
| `BadgeGreenBg` | `#123015` | Background for `Verified`, `ACTIVE`, `COMPLETE` chips |
| `BadgeGreenInk` | `#73D358` | Text inside status badges |
| `NoticeBg` | `#13314D` | Blue notice banner background on Confirm screen |
| `NoticeInk` | `#5FA6E8` | `"Notice"` heading inside blue banner |
| `Red` | `#D85C5C` | Errors, revoked/expired badges, debit amounts & down-triangle, QR scan line |
| `Line` | `#2B353D` | `HorizontalDivider` and unselected card borders |

### Typography & Responsiveness
- `WalletTypography` (`Theme.kt`): `FontFamily.SansSerif`, clean scale (`20.sp` titleLarge down to `11.sp` bodySmall/labelSmall).
- Tabular figures (`TextStyle(fontFeatureSettings = "tnum")`) applied to balances, Fonepoints, and transaction amounts so digits align cleanly and never clip (`softWrap = false`, `maxLines = 1`, `TextOverflow.Ellipsis`).
- Tablet & foldable responsiveness: `MainHost` caps centered content at `widthIn(max = 600.dp)` (`460.dp` on `ActivationScreen`), horizontal scroll strips on chips/recents prevent clipping down to `320dp` small phones.

---

## 3. Authentication, Session Persistence, Licence Expiry & Telegram Bot

### Login / Logout & Refresh Rules
1. **No password/MPIN at login**: Login (`ActivationScreen`) takes `Mobile Number` (6-15 digits) + `Licence Key` (or `Telegram Token`).
2. **Bootstrap Admin Key**: `ADMIN-0001` (`BOOTSTRAP_ADMIN_KEY` in `Models.kt`) creates an admin account (`isAdmin = true`, `canLoad = true`, never expires).
3. **Refresh / Restart Behavior**:
   - Refreshing balance (`BalanceCard` circular `ic_history` refresh button -> `vm.refresh()`), rotating the screen, or reopening the app **NEVER sends a valid user back to the login screen**.
   - Navigation state (`val nav = Nav()`) lives inside `WalletViewModel` so rotation/recreation keeps the active screen.
   - `AppRoot` checks `vm.refresh()` on `ON_RESUME`. The user is ONLY returned to `ActivationScreen` when:
     - Their licence key or Telegram token has **expired** (`expiresAt != null && now > expiresAt`) or been **revoked** by Admin, OR
     - The user explicitly taps **Logout** in `MenuScreen`.
   - If redirected due to expiry, `ActivationScreen` shows `vm.expiredNotice` and allows **renewing the existing account** with a fresh key/token while keeping all balance, transactions, profile photo, and favorites intact!
4. **Admin Toggle (`enabled` / `canLoad`)**: If Admin toggles `App enabled = false` for a user, the user sees `BlockedScreen` until re-enabled or logged out.

### Admin Licence Key Expiry (`MenuAdminScreens.kt` & `Repository.kt`)
- `LicenceKey` has `expiresAt: Long?` (`null` = never expires) and `issuedVia: String` (`"ADMIN"` or `"TELEGRAM"`).
- `AdminScreen` lets the admin pick key duration (`1 Day`, `7 Days`, `30 Days`, `1 Year`, `No Expiry`), generate `New key (load)` / `New key (no load)`, **extend expiry (`+30d`)**, **revoke keys**, toggle user `App enabled` / `Can load money`, and **adjust user balance**.

### Telegram Bot Token Protocol (`telegram_bot/bot.py` & `Models.kt`)
- **Format**: `TG1-<CAN_LOAD:1|0>-<EXP_EPOCH_SEC_OR_0>-<NONCE>-<SIG10>`
  - Example: `TG1-1-1799999999-A4F9C2-8D31B9A2C1`
  - `SIG10`: First 10 uppercase hex chars of `HMAC-SHA256(secret, "TG1|<load>|<exp>|<nonce>")`.
- **Shared Secret**:
  - Android: `TELEGRAM_BOT_SHARED_SECRET` in `Models.kt`.
  - Telegram Bot: `BOT_SHARED_SECRET` in `telegram_bot/bot.py`.
  - **CRITICAL**: Change both to the same private random string before building a release APK!
- **Bot Commands** (`telegram_bot/bot.py`, pure Python stdlib, no pip dependencies):
  - `/start` -> displays user's Telegram Chat ID
  - `/genkey <days|never> <load|noload>` -> issues a signed token with expiry date
  - `/verify <TG1-...>` -> checks signature + expiration date
- **Future Remote Backend Upgrade**: To validate/revoke Telegram tokens centrally over the internet later, swap `LocalWalletRepository` with a Retrofit/Ktor implementation of `WalletRepository` in `WalletViewModel.kt`. Zero UI changes needed.

---

## 4. Complete Screen & File Inventory (Matched Against All 30 Screenshots)

| File | Screens / Responsibilities | Matched Reference Screenshots |
|---|---|---|
| `MainActivity.kt` | `AppRoot` session/expiry gate, `MainHost` 18-route host, 5-slot `BottomBar` with raised green center QR ring | `homepage-1balance.png` |
| `Models.kt` | `User`, `LicenceKey` (w/ `expiresAt`), `Txn`, `FavoriteQr`, `SupportTicket`, `Db`, `Target`, `TelegramLicenceToken` | Data model layer |
| `Repository.kt` | `WalletRepository` & `LocalWalletRepository` (`SharedPreferences` JSON, profile phone/name cascade across txns/keys/tickets, licence renewal) | Persistence layer |
| `WalletViewModel.kt` | Holds `db`, `nav`, `expiredNotice`, `refresh()`, `act {}`, `isSessionExpired()` | State layer |
| `Nav.kt` | `Route` sealed hierarchy (`18` routes) + `Nav` backstack helper | Navigation layer |
| `Theme.kt` | Exact hex `Pal` + `WalletTypography` + `WalletTheme` | Global theme |
| `Components.kt` | `AppIcon`, `TopBar`, `GreenButton`, `GhostButton`, `Panel`, `Kv`, `BalanceCard` (eye toggle + interactive refresh), `NoticeBanner`, `Avatar`, `Field`, `PickerField` | Global shared UI |
| `AuthScreens.kt` | `ActivationScreen` (mobile + key/Telegram token + expiry notice), `BlockedScreen` | Auth layer |
| `HomeScreen.kt` | Header (`Hi, <name>`), Balance/Eye/Fonepoints editor, 4 Quick Actions (`Load Money`, `Send Money`, `Bank Transfer`, `Remittance` dialog), display-only service grids, ads, floating `LENDING` + `Scan & Pay` on scroll | `homepage-1balance.png`, `homepage-1-hidebalance.png`, `homepage2-scroll.png`, `homepage-3-scroll.png` |
| `SendScreens.kt` | `SendScreen` (Recent transfers, Mobile w/ contact picker / Email tabs, Bank transfer, Escrow history), `SendAmountScreen` (3x4 keypad + eScrow switch), `SendDetailsScreen` (editable amount, 2-col radio Purpose, Remarks), `ConfirmScreen` (Notice + summary + optional 4-digit MPIN sheet + biometric confirm), `SuccessScreen` (`Payment Successful!`, copyable Txn Code, PDF receipt, `SplitPaymentDialog`) | `sendmoneypage.png`, `sendmoney-recommandation.png`, `usershow,usingqr.png`, `fullsendmoney.png`, `sendmoneycoinform.png`, `sendmoney-laststeppasswordmpin.png`, `successfulsendmoney.png` |
| `LoadScreens.kt` | `LoadMoneyScreen` (`Link another account` bank linker, Internet Banking, Load Via Card, Cash Points), `LoadViaScreen` (search, `WE ACCEPT` VISA/Mastercard/UnionPay strip, Domestic/Intl rows), `LoadCardScreen` (`me.canLoad` gate, `+500..+5000` chips, Purpose, Clear/Check), `BankPicker` (44 Nepal banks + live search) | `loadmoneypage.png`, `loadviacardpage.png`, `domesticcard.png`, `domesticcard-banklist.png`, `internationalcard.png` |
| `QrScreens.kt` | `ScanQrScreen` (CameraX + MLKit live scanner, animated red laser, torch, 1X/2/3 zoom, gallery QR decode, expandable `My QR` / `Favorite QR` sheet, Download QR PNG, Share), `ScanResultScreen` (all parsed fields + pre-filled amount + Pay + Favorite + Scan Again) | `scanqrfunctional.jpg`, `qrshowown.jpg` |
| `StatementScreens.kt` | `StatementScreen` (Search, All/Debit/Credit filter, CSV export, Share summary, date-grouped ledger), `TxnDetailScreen` (Withdrawable/Pending/Lien card, Split Payment, `RaiseIssueDialog` creating persisted `SupportTicket`, PDF export, `DONE` / `RAISE ISSUE` / `FINISH`) | `statementpage-sane.png`, `paymentstatement-1.png`, `sendmoneystatement.jpg`, `moneyreceivestatement.jpg`, `receivemoney-2scroll.jpg` |
| `ProfileScreens.kt` | `ProfileScreen` (Avatar + edit pencil + Verified/ACTIVE badges + `<app> Point`, synced balance/eye toggle, editable Fonepoints, info dialogs), `EditProfileScreen` (gallery avatar picker, name, mobile number, email, address with cascade update) | `profilepreview.png`, `profilepreview-balancetoggle.png` |
| `MenuAdminScreens.kt` | `MenuScreen` (Profile header, Admin link, Settings, persistent Permissions switches, 4-digit MPIN setup, Biometric toggle, Expiry display, explicit Logout), `HelpScreen` (Support Tickets, expandable FAQs, Grievance Officer, `+ GET SUPPORT`), `AdminScreen` (Users, `Adjust Balance`, Key expiry selector, `+30d`, `Revoke`) | `menupreview.png`, `menupreview-2.png`, `menupreview-3.png`, `mrenu-preview-4.png`, `helpandsupportpic.png` |
| `Utils.kt` | `BANKS` (44), `PURPOSES` (6), `maskName`, `readPickedPhone`, `qrBitmap`, `saveBitmap`, `exportTxnPdf`, `exportStatementCsv`, `decodeQrFromUri`, `parseQr` (JSON + EMVCo/Fonepay TLV `000201...` + URL/query + plain phone) | Helpers |

---

## 5. Known Intentional Differences vs Reference Screenshots

Per Owner Decisions in `AGENT_PROMPT_46a53253.md`:
1. **Home lower service grids & top bar utility icons (`ic_search`, `ic_bell`, `ic_chatbot`)**: Rendered identically to screenshots as **display-only** placeholders (`Owner Decision 2`).
2. **Home promotional photo banners (`Hotel Bookings?`, `Sahara Health Insurance` people photo, `Book International Flights` airplane)**: Implemented as dark-themed Compose vector cards using `Pal` colors and `res/drawable` icons rather than bundled third-party stock photography.
3. **Send Confirm MPIN Step**: Because login uses passwordless mobile + licence key, `ConfirmScreen` immediately confirms by default; setting a 4-digit MPIN in `Menu -> Security -> Change MPIN` activates the `Confirm MPIN` bottom sheet matching `sendmoney-laststeppasswordmpin.png`.
4. **Placeholder Brand**: All `"eSewa"` text in screenshots uses `@string/app_name` dynamically.

---

## 6. Build & Sign Instructions on Linux

Ensure JDK 17 and Android SDK (API 35) are installed (`ANDROID_HOME` configured):

```bash
cd WalletApp
gradle assembleDebug
```

For a signed release APK:
```bash
cd WalletApp
gradle assembleRelease
keytool -genkey -v -keystore release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias wallet
apksigner sign --ks release.jks --out WalletApp-release-signed.apk app/build/outputs/apk/release/app-release-unsigned.apk
```

Checklist for the next AI when running in an Android Studio / SDK environment:
1. Run `./gradlew assembleDebug` (or `gradle assembleDebug`) and fix any Compose/Kotlin version deprecations if found on actual compiler output.
2. Replace `TELEGRAM_BOT_SHARED_SECRET` (in `Models.kt`) and `BOT_SHARED_SECRET` (in `telegram_bot/bot.py`) with a private production secret, and update `BOOTSTRAP_ADMIN_KEY`.
3. Test on a physical Android device (CameraX live QR scan + gallery QR picker + Downloads CSV/PDF export + phone number cascade update in Edit Profile + licence expiry logout/renewal).
