# 01 — Complete Feature Inventory & Implementation Status

Every feature below was verified directly from `AndroidManifest.xml`, `smali*` source trees, `assets/`, and `res/`. Visibility in UI/manifests alone was never treated as proof of implementation; each module was checked down to its `Activity`, `ViewModel`, `Repository`, network layer, or native SDK.

Status legend:
- **Functional (Client Complete)**: Real UI, ViewModel/Controller logic, and live API/SDK integration implemented in client bytecode (requires live eSewa backend + valid auth session to execute).
- **Functional (Offline / Local)**: Works locally on-device using bundled assets, SMS shortcodes, Room DB, or TOTP/HCE cryptography.
- **Partial / Incomplete**: Scaffolded classes or empty interfaces found in bytecode.
- **External / Embedded Binary SDK**: Delegates to compiled AOT Flutter (`libapp.so`), KMP Compose SDK, or WebView mini-app.

---

## 1. Core Wallet, Auth & Navigation

| Feature | Entry Point / Key Classes | Status | Notes |
|---|---|---|---|
| **Splash & Deep Link Router** | `com.f1soft.esewa.activity.splash.ui.SplashScreenActivity` | Functional (Client Complete) | Checks device integrity (`boot_state`), network debug flag, handles `/d/`, `/pay/`, `esewa.com.np/a?code=...&id=...`, widget launches, promo QR links |
| **Onboarding** | `com.f1soft.esewa.activity.onboarding.OnboardingActivity` | Functional (Client Complete) | First-run walkthrough |
| **Login / Password / Biometric** | `PasswordActivity`, `BiometricLoginActivity`, `MpinToLoginBufferPageActivity` | Functional (Client Complete) | Supports password, biometric prompt, and quick links to offline Pay & Support |
| **Registration & Token Flows** | `RegistrationActivity`, `TokenRegistrationActivity`, `DeviceRegistrationActivity` | Functional (Client Complete) | SMS/OTP token verification via `auth-gw.esewa.com.np` |
| **MPIN Security & Reset** | `MpinActivity`, `ForgotMpinActivity`, `TokenResetMpinActivity`, `TokenResetMpinNewActivity`, `MpinPopUpDialogFragment` | Functional (Client Complete) | Regex validation, MPIN popup challenge before payments |
| **Home Dashboard** | `HomeScreenActivity`, `HomeScreenViewModel`, `HomeScreenApiService`, `LandingPageItemsAdapter` | Functional (Client Complete) | Dynamic API-driven dashboard + MQTT live widget updates + `assets/landingpage/` offline JSON |
| **Balance & Reward Bar** | `BalanceAndRewardManager`, `BalanceAndRewardViewModel`, `BalanceZeroActivity` | Functional (Client Complete) | Live/cached available balance, lien balance, secondary balance, eSewa Rewards & Fonepoints, eye-toggle (`balanceStatus`) |
| **Offline SMS Mode** | `OfflineModeInfoActivity`, `OfflineProductListActivity`, `assets/landingpage/landing_page_items_offline.json` | Functional (Offline / Local) | Dispatches formatted SMS shortcodes when internet is unavailable (`smsModeBanner`) |
| **Dashboard Customization** | `DashboardCustomizeActivity`, `DashboardServicesDao` | Functional (Client Complete) | Local Room persistence for personalized services |

---

## 2. Money Movement (Send, Request, Load, Withdraw)

| Feature | Entry Point / Key Classes | Status | Notes |
|---|---|---|---|
| **P2P Send Money (Online Flow)** | `FundTransferActivity`, `nav_graph_fund_transfer.xml` (`FundTransferEsewaIdFragment` → `Amount` → `Purpose` → `Confirmation` → `MiniStatement`) | Functional (Client Complete) | Multi-step Jetpack Navigation flow, secured/managed FT support, recent contacts, MPIN auth |
| **Send Money (Offline SMS / Legacy)** | `com.f1soft.esewa.user.activity.SendMoneyActivity` | Functional (Offline / Local) | Uses `BALTXN` product code & `SmsShortCode` for offline SMS transfer |
| **Secured Fund Transfer (Escrow)** | `SecuredFundTransferHistoryActivity`, `FundReleaseMiniStatementActivity`, `ComplainConfirmationActivity` | Functional (Client Complete) | Supports hold/release, dispute filing, notify sender |
| **Request Money** | `RequestMoneyActivity`, `RequestMoneyConfirmationActivity`, `RequestMoneyHistoryActivity`, `AcceptRequestMoneyActivity`, `RejectRequestMoneyActivity` | Functional (Client Complete) | Full lifecycle: initiate, accept, decline, cancel, summary |
| **Digital Dakshina (Gifting)** | `DigitalDakshinaActivity`, `DigitalDakshinaRepositoryImpl` | Functional (Client Complete) | Festive P2P gifting with Lottie (`animation_dashain.lottie`) |
| **Bank Transfer (Wallet → Bank)** | `BankTransferActivity`, `SearchBankTransferActivity`, `BankTransferApiService` | Functional (Client Complete) | Room-cached banks + saved banks, commission validation, MPIN/OTP |
| **Inter-Wallet Fund Transfer** | `InterWalletDashboardActivity`, `InterWalletFundTransferActivity` | Functional (Client Complete) | `/api/gprs/user/iwft/wallets` & `transaction/book` |
| **ATM Cardless Withdrawal** | `AtmWithdrawActivity`, `BankAtmWithdrawActivity`, `SearchAtmWithdrawActivity`, `HistoryAtmWithdrawActivity`, `OtpSuccessActivity` | Functional (Client Complete) | Multi-bank OTP-based ATM cash withdrawal |
| **Agent Cashout / Withdraw** | `AgentWithdrawNewActivity`, `APIFilter` (`/cashout/*`) | Functional (Client Complete) | Agent-assisted cash-in/cash-out |
| **Auto Withdraw** | `AutoWithdrawActivity`, `AutoWithdrawSuccessActivity`, `AutoWithdrawApiService` | Functional (Client Complete) | Automated sweep to eligible linked bank |
| **Load Money — Hub & E-Banking** | `LoadFundListActivity`, `LoadFundBankingActivity` | Functional (Client Complete) | Internet banking & mobile banking gateways |
| **Load Money — Linked Bank (Direct Debit)** | `BankAccountActivity`, `BankListActivity`, `BankAccountFormLinkActivity`, `OtpVerificationActivity`, `LoadMoneyFromLinkedAccount`, `LoadFundOtpVerificationActivity`, `LinkedAccountActivity` | Functional (Client Complete) | Link accounts (NPS/NMB/BankXP/Legacy) + OTP load |
| **Load Money — Counter Deposit** | `LoadFundCounterDepositActivity` | Functional (Client Complete) | Counter deposit bank instructions & booking |
| **Load Money — Card (Legacy & Intl)** | `LoadViaCardActivity` (CompassPlus/Cybersource), `IntlCardLoadActivity` | Functional (Client Complete) | Card load signing, service charge, commission, verification |
| **Load Money — Domestic Card (Refactor)** | `refactor/mf/cardload/domestic/` (`DomesticCardLoadApiService`, `Repository`, `ViewModel`) | **Incomplete / Empty Scaffold** | Classes exist with 0 methods; unimplemented refactor stub |

---

## 3. QR Scan & Pay + Offline Payments

| Feature | Entry Point / Key Classes | Status | Notes |
|---|---|---|---|
| **QR Camera Scanner** | `QRCodeScannerActivity` | Functional (Client Complete) | Real CameraX `PreviewView` + MLKit `BarcodeScanner` + zoom (`1x`/tabs) + torch + gallery scan |
| **Scan & Pay Checkout (V2 & Legacy)** | `ScanAndPayActivityV2`, `ScanAndPayActivity` (legacy) | Functional (Client Complete) | Parses Fonepay/NPCI cross-border/eSewa QR, discount/charge calc, promo code, PFM category |
| **Favorite QR & My QR** | `FavQrRepositoryImpl`, `QRGenerateUtil`, `QRCodeGenerator` | Functional (Client Complete) | Cloud-synced favorite QRs + local ZXing QR generation |
| **Promo Code QR & Employee QR** | `PromocodeQrActivity`, `WebViewEsewaEmployeeActivity` | Functional (Client Complete) | App links & internal employee diary QR |
| **Offline Payment (NFC HCE & CP-QR)** | `OfflinePaymentActivateActivity`, `OfflinePaymentTokenVerificationActivity`, `OfflinePaymentSuccessScreenActivity`, `OfflinePayActivity`, `HCECardService` | Functional (Client Complete) | FoneTag wallet linking, TOTP token generation (`TotpGenerator`), NFC HCE APDU card emulation + offline QR |

---

## 4. Statements, Receipts & PFM

| Feature | Entry Point / Key Classes | Status | Notes |
|---|---|---|---|
| **Account Statements & Filters** | `StatementActivity`, `StatementFilterFragment`, `GenericFilterActivity` | Functional (Client Complete) | Filter by channel, debit/credit, quick txn, status, date; Excel & PDF export |
| **Individual Transaction Receipt** | `IndividualStatementActivity`, `IndividualStatementService` | Functional (Client Complete) | Centralized PDF download (`libpdfium`), PFM expense categorization, airline/bus/event ticket details |
| **Post-Transaction Screen** | `PostTransactionActivity`, `PostTransactionViewmodel` | Functional (Client Complete) | `COMPLETE`/`PENDING`/`AMBIGUOUS`/`CANCELLED` states, banners, save payment, PFM tag, bill-split handoff |
| **Finance Manager (PFM)** | `FmDashboardActivity`, `FmOnboardingActivity`, `FmBudgetActivity`, `FmCategoryActivity`, `FmEntryFormActivity`, `FmStatementActivity`, `SpendingTransactionsActivity` | Functional (Client Complete) | Income/expense tracking, budgets, trend charts, walkthroughs |

---

## 5. Social, Financial, Travel, Utilities & Embedded SDKs

| Category | Features & Entry Points | Status |
|---|---|---|
| **PayCircle (Social P2P)** | `PcOnboardingActivity`, `PcDashboardActivity`, `PcGroupDetailActivity`, `PcBillSplitMainActivity`, `PcGiftActivity`, `PayRequestActivity`, `PcQrActivity` (`66` API endpoints in `PcApiService`) | Functional (Client Complete) |
| **FinHub (Loans) & Savings & SIP** | `FinhubDashboardActivity` (`13` endpoints), `SavingDashboardActivity` (SAYP & GS, `19` endpoints), `KumariSipRegistrationActivity` (`5` endpoints), `CommonLoanSubscriptionActivity` | Functional (Client Complete) |
| **Insurance & Health** | `EsewaHealthCareHomeActivity`, `EsewaHiBaseActivity` (claims, e-card), `PropertyInsuranceBaseActivity` (Tayar Nepal), `MicroLifeInquiryActivity`, `BeemaSamitiInquiryActivity`, `HGIActivity`, `JyotiLifeInsuranceEnquiry`, `SanimaLifeConfirmation`, `DarshanTechInsuranceInquiryActivity`, `Cogent` hospitals, `SukrarajHospitalEnquiryActivity`, `MentalHospitalActivity` | Functional (Client Complete) |
| **Travel & Ticketing** | `SearchFlightActivity` (Domestic), `FlightSearchActivity` (`com.esewa.dynamicintlairlinesenhanced` Intl Airlines), `BusSewaSdkLoaderActivity` → `BusSewaActivity` (KMP Compose SDK), `EsewaHotelsV2CoordinatorActivity`, `CableCarBookingActivity`, `ParkIntegrationDashboardActivity`, `CentralZooInquiryActivity`, `TrainLoaderActivity` | Functional + Embedded KMP/WebView |
| **Utilities, Govt & Education** | `NeaEnquiryActivityNew` / `NeaEnquiryActivity`, `KhanepaniPaymentEnquiryActivity`, `KUKLInquiryActivity`, `NtInternetPaymentActivity`, `WorldLinkNewSecondStepActivity`, `SubisuInquiry`, `PalsNetInquiryActivity`, `DishHomePaymentActivity`, `MeroTVPaymentActivity`, `ClearTvPaymentActivity`, `SkycomTvInquiryActivity`, `VRSInquiryActivity`, `PatakeVehicleInformationActivity`, `NTagInquiryActivity`, `DOFEEnquiryActivity`, `LoksewaSecondStepActivity`, `CitInquiryActivity`, `MeroShareDematRenewInquiryActivity`, `TmsInquiryActivity`, `DynamicFormActivity` | Functional (Client Complete) |
| **Remittance & Map** | `RemitReceiveUserInquiryActivity`, `RemitAgentsActivity`, `CashPointsActivity`, `CityExpressTransactionActivity`, `WUPickupFormActivity`, `NicAsiaRemitPickupEnquiry` | Functional (Client Complete) |
| **Merchant & Organization Portal** | `MerchantDashboardActivity`, `MerchantWithdrawConfirmationActivity` (`com.esewa.dynamicmerchant`), `EsewaMerchantLinkActivity`, `BusinessQRInfoActivity`, `CommissionReportActivity`, `CustomerActivity`, `SimActivity` | Functional (Client Complete) |
| **Support, Assistant & KYC** | `SupportIssueDashboardActivity`, `SupportIssueCreateActivity`, `EsewaAssistantActivity` (chatbot), `KycMainActivity`, `LivenessValidationActivity` (MLKit face), `DuplicateIdCorrectionMainActivity`, `MinLinkParentActivity` / `MinLinkMinorActivity` | Functional (Client Complete) |
| **Lifestyle, Rewards & Voting** | `FlutterLifestyleSdkLoaderActivity` → `FlutterLifestyleSdkHostActivity`, `FlutterFonepointsSdkLoaderActivity` → `FonepointsSdkHostActivity`, `TicketingActivity`, `NewNepalIdolActivity`, `ComedyChampionActivity`, `ReferralActivity`, `CeDashboardActivity` (Nepali Calendar + AppWidgets) | Functional / Embedded Flutter (`libflutter.so` LFS pointer missing locally) |
| **Developer / Network Debug** | `Chucker` (`com.chuckerteam.chucker.internal.ui.MainActivity`), `DeveloperOptionsHandler` | Chucker Active; `DeveloperOptionsHandler` is an empty no-op stub |
