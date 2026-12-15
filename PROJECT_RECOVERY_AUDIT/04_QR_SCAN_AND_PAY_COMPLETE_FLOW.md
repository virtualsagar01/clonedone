# 04 — QR Scan & Pay + Offline NFC/QR Complete Flow

## 1. Real Implementation vs. Visual Simulation Assessment

The QR Scan & Pay subsystem is **genuinely implemented** (not a visual simulation):
- **Camera Preview & Permissions**: Uses `androidx.camera.view.PreviewView`, `androidx.camera.core.Preview`, `ImageAnalysis`, `CameraSelector`, and `LifecycleCamera` (`QuickPermissionsActivity` / Android `CAMERA` permission in `AndroidManifest.xml`).
- **Barcode Detection**: Uses **Google MLKit BarcodeScanner** (`com.google.mlkit.vision.barcode.BarcodeScanner`) backed by bundled TFLite models (`assets/mlkit_barcode_models/barcode_ssd_mobilenet_v1_dmp25_quant.tflite`, `oned_auto_regressor_mobile.tflite`, `oned_feature_extractor_mobile.tflite`) and native `lib/arm64-v8a/libbarhopper_v3.so`.
- **QR Generation**: Uses **ZXing** (`com.esewa.core.qr.QRCodeGenerator`, `BarcodeEncoder`, `refactor/commons/qr/encode/util/QRGenerateUtil`) to render personal (`eSewa_My_QR_`), business (`eSewa_My_Business_QR_`), and PayCircle (`PcQrActivity`) QR codes.
- **Offline Tap & Pay / Consumer-Presented QR**: Uses `com.fonepay.offlinepayment.sdk` (`HCECardService` NFC card emulation + `TotpGenerator` + `OfflinePayActivity`).

---

## 2. QR Scan & Pay Execution Map

```mermaid
flowchart TD
    A[Home BottomAppBar Center QR FAB / BiometricLogin Quick Scan] --> B[QRCodeScannerActivity]
    B -->|Camera Permission Check| C[CameraX PreviewView + ImageAnalysis]
    C -->|MLKit BarcodeScanner / Gallery Image| D[Raw QR String Extracted]
    B -->|Tap My QR / Favorite QR| E[My QR BottomSheet / FavQrRepository]
    D --> F[QrValidator & QrRepositoryImpl]
    F --> G{QR Type Detection}
    G -->|Fonepay / EMVCo / NPCI Cross-Border| H[POST /api/gprs/user/scanpay/qr/v2/validation<br/>or /api/gprs/user/qr/scan/process]
    G -->|eSewa User / Merchant| I[GET /api/gprs/user/scanpay/{esewa_id}/info]
    G -->|eSewa Employee Diary| J[GET /api/gprs/user/diaries/employee_qr_details]
    G -->|Request Money QR| K[POST /api/gprs/user/request_money/validate/transaction/{requestUniqueId}]
    H & I --> L[ScanAndPayActivityV2]
    L --> M[Merchant Info + Amount + Discount/Charge Calc<br/>POST /api/gprs/user/scanpay/offline/qr/charge_discount/v2]
    M --> N[Optional Promo Code + PFM Category BottomSheet]
    N --> O[ConfirmationActivity + MpinPopUpDialogFragment]
    O --> P[POST /scanpay/make/payment/v2 or /secured]
    P --> Q[PostTransactionActivity + Lottie Status + Receipt]
```

---

## 3. Component & Service Breakdown

### A. Scanner Screen (`QRCodeScannerActivity`)
- **File**: `smali_classes4/com/f1soft/esewa/refactor/commons/qr/decode/ui/QRCodeScannerActivity.smali`
- **Layout**: `res/layout/activity_barcode_scanner.xml`
  - `androidx.camera.view.PreviewView` (`@id/barcodeScannerView`)
  - Static overlay box `@id/img_qr_box` (`@drawable/scanner_box`)
  - Zoom selector tabs (`@id/tabNew`, `@id/oneXTab`, etc.)
  - Torch toggle, gallery QR image picker, My QR bottom sheet (`layout_my_qr_bottom_sheet.xml`), Favorite QRs list (`row_fav_qr_item.xml`, empty state `lottie/lottie_empty_fav_qr.json`).
- **Favorite QR Sync (`FavQrRepositoryImpl`)**:
  - `GET /api/gprs/user/fav_qr`, `POST /api/gprs/user/fav_qr`, `PUT/POST /api/gprs/user/fav_qr/{favQRid}`, `/remove`, `/migrate`.

### B. QR Parsing & Checkout (`ScanAndPayActivityV2` + Legacy `ScanAndPayActivity`)
- **Primary Screen**: `smali_classes4/com/f1soft/esewa/refactor/mf/scanandpay/ui/ScanAndPayActivityV2.smali` (`res/layout/activity_scan_and_pay_refactor.xml`)
- **Legacy Screen**: `smali_classes4/com/f1soft/esewa/user/gprs/activity/ScanAndPayActivity.smali` (`res/layout/activity_scan_and_pay.xml`) — older implementation retained alongside V2.
- **ViewModel & States**: `ScanAndPayViewModel` (`ParsedQrUiState`, `NpciUiState`, `NavigationState`).
- **Supported Payloads**:
  - Standard eSewa P2P & Merchant QRs
  - Fonepay Dynamic/Static QRs (`isFonePayQrV2`, `billId`, `merchant_code`, `merchant_name`, `merchantCity`)
  - NPCI Cross-Border QRs (`acquiring_bin`, `acquirer_country_code`, `business_application_id`, `card_acceptor`, `amount_in_local_currency`, `countryCode`, `cross_border/note.json`)
  - Cooperative QRs (`cooperative_withdraw/cooperative_bank_code_list.json`)
- **Checkout Features**:
  - Charge & discount calculation (`ScanAndPayApiService` -> `POST /api/gprs/user/scanpay/offline/qr/charge_discount/v2`)
  - Promo code validation (`POST /api/gprs/user/payments/promocode`)
  - Save as Favorite QR (`layout_save_qr_bottom_sheet.xml`)
  - PFM Expense Category picker (`PfmBottomSheet`)
  - Final payment execution via `ConfirmationActivity` + `MpinPopUpDialogFragment` -> `/scanpay/make/payment/v2` or `/scanpay/make/payment/secured`.

---

## 4. Offline Payment (NFC HCE & Consumer-Presented QR)

- **Activation Flow**: `OfflinePaymentActivateActivity` → `OfflinePaymentTokenVerificationActivity` → `OfflinePaymentSuccessScreenActivity`
  - Endpoints (`OfflinePaymentApiService`): `POST /api/gprs/user/fonetag/link-wallet`, `/token`, `/internal/token`, `/expire/token`, `GET /offline_payment/offline_payment_config.json`.
- **Payment Flow**: `OfflinePayActivity` (`res/layout/activity_offline_pay.xml`)
  - **NFC Mode (`CP_NFC`)**: Uses `com.fonepay.offlinepayment.sdk.service.HCECardService` (`android.nfc.cardemulation.action.ACTION_CHANGE_DEFAULT`, `res/xml/apdu_service.xml`) and `TotpGenerator` for offline EMV/APDU tap-to-pay.
  - **Offline QR Mode (`CP_QR`)**: Generates a time-limited TOTP consumer-presented QR code offline.
  - **Animations**: `offline_pay_nfc.json`, `offline_pay_has_nfc.json`, `offline_pay_nfc_tap_success.json`, `offline_pay_qr.json`, `offline_pay_vie_nfc.json`.
