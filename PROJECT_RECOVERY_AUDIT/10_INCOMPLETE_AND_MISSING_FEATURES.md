# 10 — Incomplete, Missing, Deprecated & Broken Elements

This document lists every gap, unimplemented stub, missing binary, debug artifact, and legacy/duplicate implementation discovered during the audit. **No automatic fixes were applied.**

---

## 1. Unimplemented / Empty Code Scaffolds

| Finding | Exact Files | Impact & Context |
|---|---|---|
| **Incomplete Refactored Domestic Card Load** | `smali_classes4/com/f1soft/esewa/refactor/mf/cardload/domestic/repository/DomesticCardLoadApiService.smali`<br/>`.../DomesticCardLoadRepository.smali`<br/>`.../DomesticCardLoadViewModel.smali`<br/>`.../DomesticCardLoadModuleKt.smali` | All three core classes (`ApiService`, `Repository`, `ViewModel`) contain **zero methods**; `DomesticCardLoadModuleKt` only contains `<clinit>`, and no Activity is registered in `AndroidManifest.xml`. Domestic card loading still relies on the older `mf/cardload/ui/LoadViaCardActivity`. |
| **Empty `DeveloperOptionsHandler` Stub** | `smali_classes4/com/f1soft/esewa/refactor/commons/developeroptions/ui/DeveloperOptionsHandler.smali` | Implements `DefaultLifecycleObserver`, but `onCreate`, `onDestroy`, `onPause`, and `onResume` all execute immediate `return-void` no-ops. |
| **Empty `FundTransferNetworkCall` / `MFTNetworkCaller` Direct Methods** | `smali_classes3/com/f1soft/esewa/mf/p2p/fundtransfer/data/FundTransferNetworkCall.smali`<br/>`.../MFTNetworkCaller.smali` | `FundTransferNetworkCall` has 0 methods in the base class file while Volley callbacks live in R8-minified companion/helper classes (`Lic0` etc.) referenced by `FundTransferRepository` and `MFTRepo`. |

---

## 2. Missing Binary / Repository-Level Packaging Gaps

| Finding | Exact File | Impact |
|---|---|---|
| **Git LFS Pointer for Flutter Engine (`libflutter.so`)** | `lib/arm64-v8a/libflutter.so` (134 bytes), `.gitattributes` | Contains only a Git LFS pointer (`size 150563432`) instead of the compiled binary. Any attempt to repackage/run the APK directly from this repo without fetching LFS objects will crash when launching `FlutterLifestyleSdkHostActivity` or `FonepointsSdkHostActivity`. |
| **Decompiled Smali (No Original `.java`/`.kt` Source)** | `smali/` .. `smali_classes9/`, `esewa_src.geany` | Repo is an `apktool` decompilation (`esewa_merged.apk`, `v4.9.1.5`), not a Gradle source project. There is no `build.gradle`, `settings.gradle`, or Dart source for `libapp.so`. |
| **Empty Target Workspace (`src/App.tsx`)** | `/src/App.tsx`, `/package.json` | The AI Studio web workspace is currently an unpopulated React + Vite template; none of the recovered Android app UI or flows exist in the web workspace yet. |

---

## 3. Duplicate / Coexisting Legacy & Refactored Implementations

The codebase shows an active multi-year migration where older and newer versions of the same features coexist in `AndroidManifest.xml`:

| Feature | Legacy Implementation | Newer / Refactored Implementation | Risk / Note |
|---|---|---|---|
| **Send Money** | `user/activity/SendMoneyActivity` (`BALTXN` / SMS mode) | `mf/p2p/fundtransfer/ui/activity/FundTransferActivity` (`nav_graph_fund_transfer.xml`) | Dual entry points; `SendMoneyActivity` handles offline/SMS mode |
| **Scan & Pay** | `user/gprs/activity/ScanAndPayActivity` (`activity_scan_and_pay.xml`) | `refactor/mf/scanandpay/ui/ScanAndPayActivityV2` (`activity_scan_and_pay_refactor.xml`) | Older activity still declared in manifest |
| **Mobile Top-Up** | `user/activity/topup/ui/OldDirectTopupActivity` | `refactor/paymentforms/topup/view/DirectTopUpActivity` | Legacy activity retained |
| **NEA Electricity** | `refactor/mi/nea/enquiry/ui/NeaEnquiryActivity` | `refactor/mi/nea_new/enquiry/ui/NeaEnquiryActivityNew` | Both `nea` and `nea_new` registered |
| **Nepal Idol Voting** | `nepalidol/activity/NepalIdolActivity` | `refactor/awardVoting/nepalIdol/.../NewNepalIdolActivity` | Both old and new voting flows registered |
| **Domestic Airlines** | `user/gprs/activity/airlines/AirlinesRescheduleActivity` | `paymentforms/domesticairlines/*` (Booking + MyFlights) | Mixed legacy/new packages |
| **Card Load** | `mf/cardload/ui/LoadViaCardActivity` | `refactor/mf/cardload/international/IntlCardLoadActivity` + empty `domestic/` | Refactored domestic module unfinished |
| **Statement Details** | `user/gprs/activity/statement/ui/StatementActivity` | `refactor/mf/individualstatement/ui/IndividualStatementActivity` + `refactor/commons/individualstatement/` | List uses `user/gprs`, receipt uses `refactor/mf` |

---

## 4. Production Hardening / Debug Artifacts Present

- **Chucker HTTP Inspector Bundled**: `com.chuckerteam.chucker.internal.ui.MainActivity`, `TransactionActivity`, `ClearDatabaseService`, `ChuckerFileProvider`, and `ChuckerUtil.a()` are wired into the APK (`AndroidManifest.xml` + `smali_classes3/com/esewa/network/utilities/ChuckerUtil.smali`).
- **AndroidX Test Instrumentation Activities**: `androidx.test.core.app.InstrumentationActivityInvoker$*` (`exported=true`) appear in `AndroidManifest.xml` lines 528–530.
- **Compose Tooling Preview**: `androidx.compose.ui.tooling.PreviewActivity` (`exported=true`) is declared in `AndroidManifest.xml` line 526.
