# 05 — Load Money Complete Flow

The Load Money subsystem provides **five distinct funding pathways**—four functional client implementations and one incomplete refactored scaffold.

---

## 1. Load Money Hub & Entry Point

- **Screen**: `com.f1soft.esewa.loadfund.activity.LoadFundListActivity` (`res/layout/activity_load_fund_list.xml`)
- **ViewModel**: `LoadFundListViewModel`
- **Data Sources**:
  - Fetches available load options via `APIFilter` (`/load_fund/load_fund_list_v2.json`)
  - Fetches linked bank accounts (`LinkedBanksRepo`, throttled via `linked_bank_account_last_api_call_time` and cached in Room `LinkedBanksDao` / `AvailableBanksDao`).

---

## 2. Method-by-Method Execution Maps

### Method A: Linked Bank Account (Direct Debit / Instant Load) — **Functional**

```mermaid
flowchart TD
    A[LoadFundListActivity / BankAccountActivity] --> B{Account Already Linked?}
    B -->|No| C[BankListActivity -> BankAccountFormLinkActivity]
    C -->|Initiate & Validate Legacy/NPS/NMB/BankXP| D[OtpVerificationActivity -> /api/gprs/user/account_link/complete]
    D --> E[LinkedAccount Saved in UserPrefsDatabase]
    B -->|Yes| F[LoadMoneyFromLinkedAccount]
    F -->|Select Linked Bank + Amount| G[LoadMoneyRepository -> /direct_debit/validate_balance & /account_link/load/create]
    G --> H[LoadFundOtpVerificationActivity / MPIN]
    H --> I[POST /account_link/load/v2 or /direct_debit/load_fund]
    I --> J[PostTransactionActivity + Wallet Credited]
```

- **Key Files**:
  - Linking: `BankAccountActivity`, `BankListActivity`, `BankAccountFormLinkActivity`, `OtpVerificationActivity`, `AccountLinkApiService` (`/api/gprs/user/account_link/complete`, `/api/gprs/user/linked/bank_information/validate`, `/resend/token`, `/remove`).
  - Loading: `LoadMoneyFromLinkedAccount`, `LoadMoneyFromLinkedAccountVM`, `LoadMoneyRepository`, `LoadFundOtpVerificationActivity` (`res/layout/activity_load_fund_otp_verification.xml`).
  - Direct Debit helper: `mf/directdebit/` (`DirectDebitViewModel`, `LinkedAccountActivity`, `MerchantPaymentFailureActivity`).

### Method B: Mobile Banking & Internet Banking — **Functional**

```mermaid
flowchart TD
    A[LoadFundListActivity] --> B[LoadFundBankingActivity]
    B -->|Tab: Mobile Banking vs Internet Banking| C[LoadFundBankListAdapter]
    C -->|Select Bank + Enter Amount Dialog| D[GET /get_load_fund_banks]
    D --> E[POST /load_fund -> PaymentRequest / Redirect URL]
    E --> F[WebViewLoadUrlActivity / WebViewPostUrlActivity / Bank App]
    F --> G[POST /load_fund/verification]
    G --> H[Wallet Credited / Pending Status]
```

- **Key Files**: `LoadFundBankingActivity` (`res/layout/activity_load_fund_banking.xml`), `LoadFundBankListAdapter`, `LoadFundAmountButtonAdapter`, `WebViewLoadUrlActivity` / `WebViewPostUrlActivity` / `WebViewServiceRedirectActivity`.
- **Bank Caching**: `AvailableBanksDao` (`AppDatabase`).

### Method C: Counter Deposit / Shopping Mall Cash Load — **Functional**

```mermaid
flowchart TD
    A[LoadFundListActivity] --> B[LoadFundCounterDepositActivity]
    B --> C[LoadFundCounterDepositBankListAdapter]
    C -->|Select Partner Bank / Cash Point| D[POST /load_fund/counter_deposit<br/>or /load_fund/shopping_mall]
    D --> E[Display Deposit Instructions & Reference ID]
    E -->|Verification Request| F[/load_fund/shopping_mall/verification_request]
```

- **Key Files**: `LoadFundCounterDepositActivity`, `LoadFundCounterDeposit`, `ShoppingMall`, `CashPointsActivity` (map of nearby cash points).

### Method D: Card Load (Legacy CompassPlus / Cybersource & International Card) — **Functional**

1. **Legacy Card Load (`LoadViaCardActivity`)**:
   - File: `smali_classes3/com/f1soft/esewa/mf/cardload/ui/LoadViaCardActivity.smali`
   - Supports CompassPlus (`cardLoadCompass`) and Cybersource (`/cybersource_load/{service_code}/sign`, `/cybersource_load/verification`, `/card_load`, `/card_load/verification`, `/card_load/bank/details`, `/card_load/service_charge/{service_code}`, `/card_load/commission/{service_code}`).
2. **International Card Load (`IntlCardLoadActivity`)**:
   - File: `smali_classes4/com/f1soft/esewa/refactor/mf/cardload/international/ui/IntlCardLoadActivity.smali`
   - Retrofit service: `IntlCardLoadApiService` (`GET /api/gprs/user/international/card/active/service`, `GET .../commission`, `POST .../service_charge`, `POST /api/gprs/user/international/card/load`, `POST /api/gprs/user/international/card/verify` with `VerifyCardLoadForCompassPlusRequest` / `VerifyCardLoadForCybersourceRequest`).

### Method E: Refactored Domestic Card Load (`refactor/mf/cardload/domestic/`) — **Incomplete**
- **Files**: `DomesticCardLoadApiService.smali`, `DomesticCardLoadRepository.smali`, `DomesticCardLoadViewModel.smali`, `DomesticCardLoadModuleKt.smali`.
- **Finding**: All three core classes/interfaces (`ApiService`, `Repository`, `ViewModel`) contain **zero methods**. No `Activity` exists in `AndroidManifest.xml` for this refactored domestic card load package; the app still routes card loads through `LoadViaCardActivity` and `IntlCardLoadActivity`.
