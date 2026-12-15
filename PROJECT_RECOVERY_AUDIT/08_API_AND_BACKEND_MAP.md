# 08 — API, Network & Backend Communication Audit

## 1. Network Architecture Overview

The client communicates with production eSewa backend gateways rather than a local mock server, using **three transport stacks**:
1. **Retrofit 2 + OkHttp 3 + Coroutines** (modern refactored modules: `com.f1soft.esewa.refactor.*`, `com.esewa.dynamicmerchant.*`, `com.esewa.paycircle.*`, `com.esewa.dynamicintlairlinesenhanced.*`)
2. **Volley + OkHttp3 Stack** (legacy/hybrid GPRS & P2P modules routed via `VolleyRequestUtilKt`, `AppController`, `APIFilter`, `VolleyOkHttp3StackInterceptors`)
3. **MQTT (`MqttServiceImpl`, Eclipse Paho + HiveMQ)** for real-time Home Dashboard updates (`BANNER`, `DASHBOARD_CATEGORY`, `MESSAGE_CARDS`, etc.)

### Gateway Base URLs (`BaseUrlProvider.smali` & `APIFilter.smali`)
- `https://gateway.esewa.com.np` (User, Org, MF, Checkout, Calendar, Reporting via `/api-gw/esewa-{service}`)
- `https://auth-gw.esewa.com.np` (Auth, Registration, Token Refresh, Forgot MPIN)
- `https://user-gw.esewa.com.np` (User Notifications & Profile Services)
- `https://merchant-gw.esewa.com.np` (Merchant Internal)
- `https://mf-gw.esewa.com.np` (Microfinance / MF Internal)
- `https://appint-gw.esewa.com.np` (App Internal, e.g., Employee Diaries)
- `https://eva-gw.esewa.com.np` (eSewa Assistant Chatbot)
- `https://ruts-gw.esewa.com.np` & `https://pnr-gw.esewa.com.np` (RUTS / PNR Travel Gateways)
- `https://cdn.esewa.com.np` (Static Config JSONs & HTML forms under `/esewa_gprs/...` and `/ui/...`)

### Security, Interceptors & Inspection
- **Auth & Token Lifecycle**: `SessionManager`, `DeviceSessionManager`, `WidgetSessionManager`, `TokenRefreshService`, `UrlInterceptor`, `@AuthorizationRequired`, `@MerchantAuthRequired`, `OtpHeaders`, `WidgetHeaders`.
- **Payload Encryption**: `GprsJweManager` (JWE encryption), `AES` (`ECB`/`CBC`), `HashEncryption`, `RsaEncryptDecryptManager`, `SmsRsaKeyManager`.
- **HTTP Debugging**: `ChuckerUtil.a()` builds `ChuckerInterceptor` (`RetentionManager$Period.ONE_DAY`) + `ChuckerWebViewClient`.
- **Flutter SDK Env Keys**: `assets/flutter_assets/config.env` & `config.env.stag` declare keys `BASE_URL`, `EVENTS_BASE_URL`, `EVENTS_AUTH_BASE_URL` (values intentionally omitted).

---

## 2. Frontend-to-Backend Execution Matrix (Key Flows)

| Feature | Screen | Frontend File | Function / Handler | Service / Repo | Method | Endpoint | Headers / Auth | Request Body / Params | Backend Controller / DB | Response & UI Behavior |
|---|---|---|---|---|---|---|---|---|---|---|
| **Auth / Login** | `PasswordActivity` / `BiometricLoginActivity` | `smali_classes4/.../resource/apptext/APIFilter.smali` | Login / Auth Volley & Retrofit | `SessionManager` / `APIFilter` | `POST` | `/authenticate/v2`, `/postlogin`, `/token/refresh` (`auth-gw`) | Device/App headers + JWE/encrypted creds | Credentials / MPIN / Refresh token | External eSewa Auth Gateway (not in repo) | Stores session tokens; navigates to `HomeScreenActivity` |
| **Home Dashboard** | `HomeScreenActivity` | `HomeScreenActivity.smali` | `o2()` -> `HomeScreenViewModel` | `HomeScreenApiService` / `HomeScreenRepositoryImpl` | `POST` / `GET` | `/api/app/auth/landing_page/dashboard`, `/services`, `/banners`, `/message_cards`, `/api/gprs/user/notification/count_new`, `/api/gprs/user/reward_point/breakdown` | `@AuthorizationRequired` Bearer / Session | User/device metadata, showcase level | External Gateway + MQTT live pushes | Renders categorized services, banners, alerts, unread count, cached balance |
| **Balance & Reward** | Home Toolbar | `BalanceAndRewardManager.smali` | `n()` / `BalanceAndRewardViewModel` | `BalanceAndRewardApiService` / `BalanceAndRewardRepositoryImpl` | `GET` | `/api/gprs/user/reward_point/breakdown`, `/balance_zero/balance_zero.json` | Session auth | User session | External Wallet Service; local cache in `BalanceAndRewardManager` | Updates available/lien/secondary balance & reward points; `balanceStatus` toggles visibility |
| **Send Money (Online)** | `FundTransferActivity` (`FundTransferAmountFragment`, `ConfirmationFragment`) | `.../fundtransfer/ui/fragment/a.smali` | `onClick` / `FundTransferViewModel` | `FundTransferRepository` -> `VolleyRequestUtilKt` | `POST` | `/fund_transfer/validate`, `/fund_transfer/v1/secured`, `/managed_ft/payments/initiate` | Auth + `tpin` (MPIN) | `receiver_esewa_id`, `amount`, `purpose`, `remarks`, `tpin` | External eSewa P2P Service (not in repo) | Navigates to `FundTransferMiniStatementFragment` or `PostTransactionActivity` |
| **Send Money (Offline)** | `SendMoneyActivity` | `SendMoneyActivity.smali` | `onClick` -> `ConfirmationUtilKt.b` | `SmsShortCode` / SMS Manager | `SMS` | Carrier SMS shortcode (`BALTXN`) | `tpin` / SMS RSA key | Product code `BALTXN`, target ID, amount | Telecom SMS Gateway | Sends offline SMS transaction; no HTTP call |
| **Bank Transfer** | `BankTransferActivity` | `BankTransferActivity.smali` | `BankTransferViewModel` | `BankTransferApiService` / `BankTransferRepositoryImpl` | `GET` / `POST` | `/api/gprs/user/bank_information/withdraw`, `/api/gprs/user/bank/withdraw/validate`, `/commission`, `/bank/withdraw/v2/secured` | Session auth + MPIN | Bank swift, account number, amount | External Bank Transfer Service + Room `BankTransferBanksDao` | Shows commission; triggers `PostTransactionActivity` |
| **QR Validation & Pay** | `QRCodeScannerActivity` → `ScanAndPayActivityV2` | `QRCodeScannerActivity.smali`, `ScanAndPayActivityV2.smali` | `ScanAndPayViewModel` | `QrApiService`, `ScanAndPayApiService` | `POST` / `GET` | `/api/gprs/user/scanpay/qr/v2/validation`, `/api/gprs/user/qr/scan/process`, `/api/gprs/user/scanpay/offline/qr/charge_discount/v2`, `/scanpay/make/payment/v2` | Session auth + MPIN | Raw QR payload, amount, merchant code, promo | External QR/Fonepay Gateway | Populates merchant/NPCI screen; executes payment → `PostTransactionActivity` |
| **Offline NFC / CP-QR** | `OfflinePaymentActivateActivity` → `OfflinePayActivity` | `OfflinePayActivity.smali`, `HCECardService.smali` | `OfflinePaymentSdkHandler` | `OfflinePaymentApiService` | `POST` / `GET` | `/api/gprs/user/fonetag/link-wallet`, `/token`, `/internal/token`, `/expire/token` | Session auth | Device/wallet link token | External FoneTag Service + Local `TotpGenerator` | Offline TOTP QR & NFC HCE APDU operate without network |
| **Load Money (E-Banking)** | `LoadFundListActivity` → `LoadFundBankingActivity` | `LoadFundBankingActivity.smali` | `LoadFundListViewModel` | `APIFilter` / `Volley` | `GET` / `POST` | `/get_load_fund_banks`, `/load_fund`, `/load_fund/verification` | Session auth | `BankId`, amount, payment mode | External Bank Gateway + WebView redirect | Opens bank WebView/URL; verifies credit |
| **Load Money (Linked Bank)** | `LoadMoneyFromLinkedAccount` → `LoadFundOtpVerificationActivity` | `LoadMoneyFromLinkedAccount.smali` | `LoadMoneyFromLinkedAccountVM` | `LoadMoneyRepository`, `AccountLinkApiService` | `POST` | `/direct_debit/validate_balance/...`, `/account_link/load/create`, `/account_link/load/v2`, `/direct_debit/load_fund` | Session auth + `tpin`/OTP | `bank_code`, amount, OTP token | External Direct Debit Service + Room `LinkedBanksDao` | Credits wallet; opens `PostTransactionActivity` |
| **Load Money (Intl Card)** | `IntlCardLoadActivity` | `IntlCardLoadActivity.smali` | `IntlCardLoadViewModel` | `IntlCardLoadApiService` | `GET` / `POST` | `/api/gprs/user/international/card/active/service`, `/load`, `/verify` | Session auth | Card gateway booking & CompassPlus/Cybersource verify | External Card Gateway | Credits wallet after 3DS/WebView verification |
| **Load Money (Domestic Refactor)** | *None* | `DomesticCardLoadApiService.smali` | *None (0 methods)* | `DomesticCardLoadRepository` (empty) | *N/A* | *None* | *N/A* | *N/A* | *Unimplemented* | Stubbed refactor; production uses `LoadViaCardActivity` |
| **Statements & Receipts** | `StatementActivity` → `IndividualStatementActivity` | `StatementActivity.smali`, `IndividualStatementActivity.smali` | `StatementViewModel`, `IndividualStatementViewModel` | `StatementRepo`, `IndividualStatementService` | `GET` / `POST` | `/api/gprs/user/transactions/{transaction_code}/new`, `/centralizedPdf`, `/transactions/excel/new`, `/api/gprs/user/pfm/transaction/categories` | Session auth | Filters (`channel`, `status`, `dr/cr`, date), `transaction_code` | External Reporting Service | Renders paginated list, detail receipt, PDF (`libpdfium`), or Excel export |
| **PayCircle** | `PcDashboardActivity` & 19 child activities | `PcApiService.smali` | PayCircle ViewModels/Delegates | `PcApiService` (66 endpoints) | `GET` / `POST` | `/esewa-paycircle/api/pay_circle/...`, `/esewa-user/api/gprs/user/pay_circle/fund_transfer` | Session auth + MPIN | Friend/group/bill-split/gift payloads | External PayCircle Microservice | Real-time social feed, bill splits, P2P requests, gifts |
| **PFM / Savings / FinHub** | `FmDashboardActivity`, `SavingDashboardActivity`, `FinhubDashboardActivity` | `FinanceManagerApiService`, `SavingApiService`, `FinhubApiService` | Feature ViewModels | Retrofit Services | `GET` / `POST` | `/api/gprs/user/pfm/*` (19), `/api/gprs/user/saving/*` (19), `/api/gprs/user/lending/*` (13) | Session auth + MPIN/OTP | Budgets, saving enrollment, loan eligibility/booking | External Financial Microservices | Updates budgets, savings plans, active loans |
| **Merchant Portal** | `MerchantDashboardActivity` | `DynamicMerchantApiService.smali` | Merchant ViewModels | `DynamicMerchantApiService` (13 endpoints) | `GET` / `POST` | `api/gprs/user/linked_merchant/*` | `@AuthorizationRequired` + `@MerchantAuthRequired` + `tpin` | `queryMap`, `transaction_code`, `JsonObject` | External Merchant Service | Shows merchant balance, mini-statement, bank/wallet withdraw |
| **Plotline Analytics** | Embedded `PlotlineWidget` | `so/plotline/insights/Network/e.smali` | Plotline SDK | Plotline Retrofit Service (18 endpoints) | `GET` / `POST` | `/sdk/init`, `/sdk/event/track`, `/sdk/campaign/trigger`, `/sdk/content/resolveWidget` | Plotline SDK auth | Session chunks, events, attributes | Plotline Cloud | Triggers in-app stories, nudges, widgets |

---

## 3. Local Mock / Static Assets vs. Live Backend Data

- **Static Bundled Assets (Not Mock Payments)**:
  - `assets/landingpage/dashboard_items_{light,dark}.json` — fallback/initial category layout config
  - `assets/landingpage/landing_page_items_offline.json` & `offline_extra_services.json` — offline SMS mode product grid
  - `assets/nea/counters.json` & `assets/khanepani/*.json` — utility counter reference catalogs
- **Live Remote Configs (`cdn.esewa.com.np`)**: Dozens of `.json` and `.html` configuration endpoints (`app_config.json`, `amount_list.json`, `terms_and_conditions.json`, etc.) are fetched at runtime rather than hardcoded.
- **No Fake/Mock Payment API Server**: Zero mock HTTP interceptor or hardcoded fake transaction engine was found; all financial mutations depend on live eSewa gateways (or carrier SMS in offline mode).
