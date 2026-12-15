# 02 — UI, Design System & Animation Inventory

This document catalogs the visual design tokens, reusable UI components, layouts, navigation patterns, and every discovered animation across the codebase. **All animations, transitions, and design tokens documented here must be preserved unless explicitly approved for modification.**

---

## 1. Visual Identity & Design Tokens

### Brand Colors (`res/values/colors.xml`)
- **Primary Brand Green**: `uikit_ec_color_primary` (`#ff29bb00`), `uikit_ec_color_primary_dark` (`#ff219600`), `uikit_ec_color_bg_green` (`#ff25a800`)
- **Green Tints & Gradients**: `uikit_ec_color_primary_bg_light` (`#ffe7f8e3`), `uikit_ec_color_primary_muted` (`#ffbfebb3`), `uikit_ec_color_icon_green_light` (`#ff74d359`), `uikit_ec_color_linear_green_start` (`#05219600`), `uikit_ec_color_linear_green_end` (`#f7219600`)
- **Theme Support**: Dedicated dark/night resource sets (`res/color-night/`, `res/drawable-night/`, `res/drawable-night-xhdpi/`, `res/values-night/`), plus theme-aware dashboard configs (`assets/landingpage/dashboard_items_dark.json` vs `dashboard_items_light.json`) and theme-aware Lottie loaders (`dark.lottie.json` vs `light.lottie.json`).

### Typography (`res/font/` & `assets/flutter_assets/fonts/`)
- **Native Android Font Family**: `esewa_asap_regular.ttf`, `esewa_asap_medium.ttf`, `esewa_asap_semibold.ttf`, `esewa_asap_bold.ttf`, `esewa_asap_italic.ttf`
- **Flutter SDK Font Family**: `Inter` (`inter_regular.ttf`, `inter_bold.ttf`), `MaterialIcons-Regular.otf`, `CupertinoIcons.ttf`, `KaTeX_Main`

---

## 2. Core Screens, Navigation & Reusable UIKit Components

### Navigation Patterns
1. **Bottom Navigation (`res/layout/layout_home_screen_bottombar.xml`)**:
   - Material `BottomAppBar` (`@style/Widget.Uikit.BottomAppBar`) with 5 slots (`weightSum="5.0"`):
     1. `@id/homeIcon` (Home)
     2. `@id/statementIcon` (Statement)
     3. `@id/qrSpace` (Center cutout/spacer for floating QR Scan FAB)
     4. `@id/supportIcon` (Support)
     5. `@id/moreIcon` (More — hosts `LottieAnimationView` `@id/lottieMoreIcon`)
   - Scroll behavior managed by `com.f1soft.esewa.refactor.commons.landingpage.util.CustomBottomAppBarBehaviour`.
2. **Jetpack Navigation Graphs (`res/navigation/`, 9 XML graphs)**:
   - `nav_graph_fund_transfer.xml`
   - `nav_graph_kyc.xml`
   - `nav_graph_duplicate_id_correction.xml`
   - `nav_graph_health_insurance.xml`
   - `nav_graph_property_insurance.xml`
   - `nav_graph_minor_link_guardian.xml` & `nav_graph_minor_link_minor.xml`
   - `nav_graph_remittance_agent_send_money.xml`
   - `nav_graph_sos.xml`
3. **Reusable `com.esewa.uikit` & `com.esewa.ett.uikit` Library**:
   - Custom Views: `LabelledTextView`, `CustomAutoCompleteTextView`, `CustomEditText`, `Banner`, `CalendarView` / `WeekCalendarView` / `YearCalendarView` (custom layout manager & snap helper), `CustomBottomSheetDialog`, `LottieCustomIconAnimatorKt`, Snackbar helpers.
   - Jetpack Compose Components: `BaseAppButtonKt` (`smali/BaseAppButtonKt*.smali`), plus 659 Compose smali files (`com.diyalotech.kmpbussewasdk` screens & skeletons, `com.esewa.ett` UI components).
4. **Shimmer / Skeleton Loaders (`res/layout/*shimmer*.xml`, 34 files)**:
   - `layout_dashboard_shimmer.xml`, `layout_dashboard_grid_shimmer.xml`, `shimmer_row_load_fund_linked_banks.xml`, `shimmer_layout_kyc.xml`, `shimmer_layout_schedule_payment.xml`, `shimmer_layout_support_dashboard_faqs.xml`, `shimmer_layout_support_dashboard_service_item.xml`, `shimmer_layout_support_view_all.xml`, `layout_esewa_remit_shimmer.xml`, `pl_push_shimmer.xml`, plus Compose `BusDetailsSkeletonKt`.

---

## 3. Complete Animation & Motion Inventory

### A. Lottie Animations (`assets/lottie/` & `res/raw/` — 151 smali references)

| Asset Path | Where Used | Implementing File(s) | Trigger Event | Type & Library |
|---|---|---|---|---|
| `assets/lottie/payment_success/{dark,light}.lottie.json` | Post-transaction success card | `PostTransactionActivity`, `activity_post_transaction.xml`, `LottieCustomIconAnimatorKt` | Transaction status = `COMPLETE` | Actual vector animation (`com.airbnb.lottie.LottieAnimationView`) |
| `assets/lottie/payment_pending/{dark,light}.lottie.json` | Post-transaction pending state | `PostTransactionActivity`, `LottieCustomIconAnimatorKt` | Transaction status = `PENDING` | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/payment_ambiguous/{dark,light}.lottie.json` | Post-transaction ambiguous state | `PostTransactionActivity`, `LottieCustomIconAnimatorKt` | Transaction status = `AMBIGUOUS` | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/ic_more/{dark,light}.lottie.json` | Home bottom bar "More" tab | `layout_home_screen_bottombar.xml` (`@id/lottieMoreIcon`), `HomeScreenActivity` | Tab render / click (`startLottieIconAnimation`) | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/ic_loader/{dark,light}.lottie.json` | Fullscreen & bottom-sheet loaders | `DialogFullscreenProgressBinding`, `BottomsheetLottieAnimatedLoaderBinding` | Async API/payment processing | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/ic_arrow/{dark,light}.lottie.json` | Directional prompt/action indicator | `LottieCustomIconAnimatorKt` | Screen/card state | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/ic_reward_esewa/{dark,light}.lottie.json` | Home & Profile eSewa Reward badge | `LayoutRewardEsewaForHomescreenBinding`, `LayoutRewardEsewaForMyprofileBinding` | Dashboard/profile load | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/ic_reward_fonepoints/{dark,light}.lottie.json` | Home & Profile Fonepoints badge | `LayoutRewardFonepointForHomescreenBinding`, `LayoutRewardPendingFonepointForHomescreenBinding` | Dashboard/profile load | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/fingerprint_ripple/fingerprint_ripple.lottie.json` & `res/raw/lottie_biometric_ripple.json` | Biometric login prompt | `BiometricLoginActivity`, `ActivityBiometricLoginBinding`, `PersistentBottomsheetBiometricLoginBinding` | Login screen / biometric prompt idle | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/offline_payment/activate_offline_payment/activate_offline_payment.json` & `..._qr.json` | Offline Payment onboarding & activation | `OfflinePaymentActivateActivity`, `ActivityOfflinePaymentActivateBinding` | Onboarding carousel / activation | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/offline_payment/pay_offline/offline_pay_*.json` (`nfc`, `has_nfc`, `nfc_tap_success`, `qr`, `vie_nfc`) | Offline NFC & CP-QR payment + Login quick action | `OfflinePayActivity`, `BiometricLoginActivity$initObservers$2$1` | Tab switch (NFC vs QR) & NFC tap success | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/lottie_empty_fav_qr.json` | QR Scanner favorite QR empty state | `QRCodeScannerActivity`, `LayoutAnimatedPlaceholderBinding` | Empty saved favorite QRs | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/promocode/promocode_gift.lottie` | Promo code alert dialog | `PromoCodeAlertFragment`, `FragmentAlertPromoCodeBinding` | Promo alert modal open | Actual dotLottie animation (`LottieAnimationView`) |
| `assets/lottie/dashain_dakshina/animation_dashain.lottie` | Festive gifting notification detail | `NotificationDetailActivity`, `ActivityNotificationDetailBinding` | Notification open | Actual dotLottie animation (`LottieAnimationView`) |
| `assets/lottie/chatbot_text_loading.json` | eSewa Assistant chat typing indicator | `EsewaAssistantActivity`, `ActivityEsewaAssistantBinding` | Waiting for bot reply | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/esewa_care/esewa_care_loading.json` | eSewa Care / Merchant loading state | `MerchantBaseActivity` | Form/payment API loading | Actual vector animation (`LottieAnimationView`) |
| `assets/lottie/sms_verification/{dark,light}.lottie.json` | OTP / SMS verification screen | `ActivityOtpSmsMessageBinding` | OTP verification wait | Actual vector animation (`LottieAnimationView`) |
| `res/raw/lottie_android_mascot.json` | Onboarding / splash / home mascot | `res/raw/` | UI showcase/loading | Actual vector animation (`LottieAnimationView`) |
| `res/raw/lottie_liveness_walk_through.json` | KYC face liveness walkthrough | `LayoutFaceTrackingIntroBinding`, `LivenessValidationActivity` | KYC liveness intro step | Actual vector animation (`LottieAnimationView`) |
| `res/raw/lottie_loader.json` | General loader | `res/raw/` | Loading state | Actual vector animation (`LottieAnimationView`) |
| `res/raw/send_gift.json` | PayCircle gift send animation | `PcGiftSendAnimationActivity` | Sending P2P gift | Actual vector animation (`LottieAnimationView`) |

### B. Programmatic, Tween, Animator & Third-Party UI Animations

| Mechanism / Resource | Where Used | Implementing File(s) | Trigger & Behavior |
|---|---|---|---|
| **Dashboard Alpha Pulse** | Home screen highlighted/promotional elements | `com.f1soft.esewa.refactor.commons.landingpage.util.AnimationUtil.a()` | Programmatic `AlphaAnimation(1.0f, 0.15f)` with `3000ms` duration, `LinearInterpolator`, `repeatCount = -1`, `repeatMode = REVERSE` |
| **Balloon Tooltip Animations (`res/anim/balloon_*.xml`, 19 files)** | Contextual onboarding tooltips & feature callouts | `com.skydoves.balloon` + `balloon_{elastic,overshoot,heartbeat,shake,fade,show_up,show_down,dispose}*.xml` | Tooltip show/dismiss/idle pulse |
| **UIKit 3-State Animated Checkboxes & Chevrons** | Forms, filters, consent toggles | `res/anim/uikit_checkbox3_animation_*.xml` (13 files), `res/animator/chevron_checked_unchecked.xml`, `chevron_unchecked_checked.xml`, `uikit_button_elevation.xml` | Checkbox state transitions & accordion expand/collapse |
| **Plotline In-App Story & Nudge Transitions** | Home screen `PlotlineWidget` & campaign dialogs | `res/anim/plotline_{fade_in,fade_out,side_in_*,side_out_*,slide_in_*,story_slide_in_bottom}.xml` | Campaign trigger from `so.plotline.insights` |
| **QR Scanner Overlay** | `QRCodeScannerActivity` (`activity_barcode_scanner.xml`) | `@id/img_qr_box` (`@drawable/scanner_box`) over live CameraX `PreviewView` (`@id/barcodeScannerView`) | Real live camera feed; bounding frame is a static drawable overlay with zoom tab selection (`@id/oneXTab`, etc.) |
| **Flutter Ink Sparkle Shader** | Embedded Flutter Lifestyle & Fonepoints SDKs | `assets/flutter_assets/shaders/ink_sparkle.frag` | Material 3 ink ripple shader on tap |
