# 09 — Data Models, Persistence & Storage Architecture

## 1. Local Databases (Android Room / SQLite & Flutter Isar)

### A. `AppDatabase` (`com.f1soft.esewa.refactor.db.AppDatabase`)
Stores **reference catalogs and public app configuration** (9 DAOs):

| DAO (`refactor/db/dao/`) | Entity (`refactor/db/entities/` or feature `db/`) | Purpose & Persistence Scope |
|---|---|---|
| `AvailableBanksDao` | `AvailableBankEntity` | Cached load-fund / banking list |
| `BankTransferBanksDao` | `BankTransferBankEntity` (`esewa_bank_transfer_banks`) | Cached bank list with `service_code`, `swift_code`, `min_amount`, `max_amount`, `regex`, `logo` |
| `DashboardServicesDao` | `GenericEntity` | Cached dashboard services & customized order |
| `DataPackDetailDao` | Data pack entity (`refactor/commons/topupanddatapack/`) | Cached telecom data pack catalog |
| `DirectTopUpProductDetailDao` | Topup entity (`refactor/paymentforms/topup/`) | Cached mobile top-up product rules |
| `EventRemindersDao` | `EventReminderEntity` | Nepali calendar events & payment reminders (survives app restart; read by Calendar Widgets & `AlarmReceiver`) |
| `KhanepaniCountersDao` | `KhanepaniCounterEntity` | Cached water utility counters |
| `NeaCountersDao` | `NeaCounterEntity` | Cached electricity utility counters |
| `SectorsDao` | `SectorEntity` | Cached domestic airline sectors |

### B. `UserPrefsDatabase` (`com.f1soft.esewa.refactor.db.UserPrefsDatabase`)
Stores **user-specific local state** (3 DAOs):

| DAO | Entity | SQLite Table / Purpose |
|---|---|---|
| `BankTransferSavedBanksDao` | `BankTransferSavedBankEntity` | `esewa_bank_transfer_saved_banks` (saved bank accounts, `swift_code`, `account_number`, `is_linked_account`, `is_selected_bank`) |
| `LinkedBanksDao` | `LinkedBankEntity` | Cached linked direct-debit bank accounts |
| `ProfileDao` | `ProfileEntity` (`auth/db/entities/`) | Cached authenticated user profile |

### C. Legacy & Embedded Storage
- **Legacy SMS DataSource (`user/sms/database/`)**: `MidaseClass`, `MidaseClassDataSource`, `SchoolFeePayment` — local lookup definitions for offline SMS payment forms.
- **Flutter Isar Database (`lib/arm64-v8a/libisar.so`)**: Embedded binary NoSQL storage used inside the Flutter Lifestyle/Fonepoints AOT module (`libapp.so`).

---

## 2. SharedPreferences, Encrypted Storage & Session Caches

| Storage Mechanism | Source Class | Persisted Keys / State |
|---|---|---|
| **Session & Token Store** | `SessionManager`, `DeviceSessionManager`, `WidgetSessionManager` (`com/esewa/network/session/`) | Access/refresh tokens, user login state, widget session flags |
| **RSA / Keystore Helper** | `SecureStorageHelper`, `RsaKeyManager`, `SmsRsaKeyManager` (`com/esewa/security/keygen/`) | Cryptographic keys & encrypted sensitive preferences |
| **URL / Environment Store** | `BaseUrlProvider` (`refactor/network/api/BaseUrlProvider.smali`) | `SERVER_TYPE` (`live`), `USER_IP_KEY`, `ORG_IP_KEY`, `GATEWAY_DOMAIN_KEY`, `AUTH_INT_IP_KEY`, `CDN_IP_KEY`, etc. |
| **Balance & Reward Cache** | `BalanceAndRewardManager` (`refactor/commons/balanceandreward/ui/`) | `balanceStatus` (visibility toggle), `cachedBalance`, `cachedAvailableBalance`, `cachedLienBalance`, `cachedSecondaryBalance`, `cachedSecondaryBalanceList`, `cachedRewardPointSummary` |
| **Load Fund Throttle** | `LoadFundListViewModel` | `linked_bank_account_last_api_call_time` |
| **Developer Preferences** | `DeveloperSavedPreferenceProvider` (`refactor/commons/developeroptions/data/`) | Internal developer option flags |

---

## 3. Core Domain & Transfer Data Models

| Domain | Key Model Classes | Notable Fields Observed |
|---|---|---|
| **Wallet & Balance** | `BalanceAndRewardResponse`, `ToggleRewardPointState`, `RewardPointState` | Available balance, lien balance, secondary balance list, eSewa reward points, Fonepoints |
| **Fund Transfer (Send Money)** | `FundTransferRequest`, `ValidateReceiverAndBalanceResponse`, `InitiateSecuredFundTransferResponse`, `FundTransferListResponse`, `RecentFundTransfer`, `PreferenceDetail`, `FundReleaseResponse` | `name`, `charge`, `amount`, `purpose`, `transferRemarks`, `chargeFromSender`, `chargeFromReceiver`, `disputeCharge`, `fromDate` |
| **QR & ScanPay** | `QrValidationRequestData`, `QrV2ValidationRequestBody`, `ParsedQrUiState`, `NpciUiState` | `isFonePayQrV2`, `merchant_code`, `merchant_name`, `merchantCity`, `billId`, `discount_amount`, `charge_amount`, `acquiring_bin`, `card_acceptor` |
| **Load Money & Account Link** | `LoadFund`, `LoadFundBanks`, `LoadFundCounterDeposit`, `ShoppingMall`, `LoadMoneyBookingRequest/Response`, `PerformLoadMoneyRequest/Response`, `AccountLinkInitiateResponse`, `VerifyCardLoadForCompassPlusRequest`, `VerifyCardLoadForCybersourceRequest` | `bank_code`, `tpin`, service charge, commission, gateway verification tokens |
| **Statements & PFM** | `IndividualStatementResponse`, `StatementInfo`, `FilterOptionsBean`, `StatementDetailBlacklistResponse`, `EsewaLoanAgreementResponse` | `transaction_code`, `module_id`, `transaction_version`, channel/status/dr-cr filter options |
| **Offline Payments** | `OfflinePaymentConfiguration`, `OfflinePayStatus`, `LinkWalletOtp`, `LinkWalletDebitToken`, `LinkWalletTokenDeactivate` | FoneTag wallet link state, TOTP seed/token, `CP_NFC` / `CP_QR` mode |
| **PayCircle** | `113` request models, `162` response models, `31` domain models (`com/esewa/paycircle/common/data/model/`) | Friends, groups, bill splits, comments, reactions, gifts, payment requests |

---

## 4. Data Lifecycle Summary (What Persists vs. What Is Ephemeral)

- **Hardcoded / Bundled in APK**: Offline SMS landing JSONs (`assets/landingpage/landing_page_items_offline.json`), NEA/Khanepani counter JSONs, MLKit TFLite models, Lottie assets, Flutter config keys.
- **Persisted Across App Restarts**: Room entities (banks, utility counters, airline sectors, saved bank accounts, linked banks, profile, calendar reminders), `SharedPreferences` (session tokens, balance visibility `balanceStatus`, cached balance/reward values, server URL selection), and Flutter Isar DB.
- **Dynamic API-Only (Ephemeral in Memory / ViewModel)**: Live transaction statements, real-time Send Money receiver validation, QR validation responses, FinHub loan offers, PayCircle feeds, and post-transaction banners disappear on refresh/navigation unless re-fetched from the backend.
