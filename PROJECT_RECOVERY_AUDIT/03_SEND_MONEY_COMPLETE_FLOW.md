# 03 — Send Money Complete Flow

The codebase implements **two distinct Send Money pathways** plus **four specialized P2P/Transfer variants**:
1. **Primary Online P2P Fund Transfer** (`FundTransferActivity` + Jetpack Navigation `nav_graph_fund_transfer.xml`) — **Functional (Client Complete)**
2. **Offline SMS / Legacy Send Money** (`SendMoneyActivity`) — **Functional (Offline SMS)**
3. **Related P2P Variants**: Secured Fund Transfer (Escrow), Request Money, Digital Dakshina, and Bank Transfer / Inter-Wallet Transfer.

---

## 1. Primary Online Flow: `FundTransferActivity` Execution Map

```mermaid
flowchart TD
    A[HomeScreenActivity / Quick Action] --> B[FundTransferActivity]
    B --> C[FundTransferEsewaIdFragment<br/>eSewa ID / Mobile / Contact Picker / Recent]
    C --> D[FundTransferAmountFragment<br/>Amount + Remarks + Secured Transfer Toggle]
    D -->|Validate Recipient & Balance via Volley| E{Validation Success?}
    E -->|No| D
    E -->|Yes: Charge & Name| F[FundTransferPurposeFragment<br/>Fetch & Select Purpose]
    F --> G[FundTransferConfirmationFragment<br/>Review Details + Charge]
    G --> H[MpinPopUpDialogFragment / Biometric Auth]
    H -->|MPIN / TPIN Header| I[VolleyRequestUtilKt -> /fund_transfer/validate & /fund_transfer/v1/secured<br/>or /managed_ft/payments/initiate]
    I --> J{Result Status}
    J -->|Success| K[FundTransferMiniStatementFragment / PostTransactionActivity]
    J -->|Pending / Ambiguous / Failure| L[PostTransactionActivity / Error Dialog]
    K --> M[BalanceAndRewardManager Refresh & Statement History]
```

### Step-by-Step Component & Code Trace

1. **Entry & Host (`FundTransferActivity`)**:
   - File: `smali_classes3/com/f1soft/esewa/mf/p2p/fundtransfer/ui/activity/FundTransferActivity.smali`
   - Hosts `res/layout/activity_fund_transfer.xml` with `NavHostFragment` wired to `res/navigation/nav_graph_fund_transfer.xml`.
   - Shared ViewModel: `FundTransferViewModel` (`smali_classes3/.../ui/FundTransferViewModel.smali`).
2. **Step 1 — Recipient Selection (`FundTransferEsewaIdFragment`)**:
   - Layout: `res/layout/fragment_fund_transfer_esewa_id.xml`
   - Supports manual eSewa ID / mobile number (`+977` / international via `InternationalNumber`), phone contact picker (`z(PhoneContact)`), recent transfers (`RecentFundTransferAdapter`), and `SECURED_TRANSFER_RECEIVER` detection.
3. **Step 2 — Amount & Secured Transfer (`FundTransferAmountFragment`)**:
   - Layout: `res/layout/fragment_fund_transfer_amount.xml`
   - Displays available balance, amount input (`TextWatcher`), and Secured Fund Transfer toggle (`FundTransferEnum.SECURED_TRANSFER`).
   - Validates receiver existence, balance sufficiency, and velocity limits (`/{transactionType}/velocity`, `/{transactionType}/velocity/receiver`) via `FundTransferRepository` -> `FundTransferNetworkCall` -> `VolleyRequestUtilKt`, returning `ValidateReceiverAndBalanceResponse` (recipient `name`, `charge`).
4. **Step 3 — Purpose Selection (`FundTransferPurposeFragment`)**:
   - Layout: `res/layout/fragment_fund_transfer_purpose.xml`
   - Loads purposes via `FundTransferViewModel` (`PurposeAdapter`, `PurposeBean`, `PurposeType`).
5. **Step 4 — Confirmation & MPIN (`FundTransferConfirmationFragment`)**:
   - Layout: `res/layout/fragment_fund_transfer_confirmation.xml`
   - Click handler implemented in `smali_classes3/com/f1soft/esewa/mf/p2p/fundtransfer/ui/fragment/a.smali`.
   - Formats numbers via `NumberUtilKt.formatNumberUpToTwoDecimals`, formats eSewa ID via `EsewaId.a`.
   - Prompts user for `tpin` (MPIN) or biometric token (`MpinPopUpDialogFragment` / `MpinPopupHandlerImpl`).
   - Builds JSON payload (`receiver_esewa_id`, `amount`, `purpose`, `remarks`, `tpin`, optional `SECURED_TRANSFER` parameters) and submits via `FundTransferRepository` / `MFTRepo` -> `VolleyRequestUtilKt.b` / `APIFilter`.
6. **Step 5 — Result, Receipt & Balance Update**:
   - Navigates to `FundTransferMiniStatementFragment` (`layout_fund_transfer_mini_statement.xml`) or `PostTransactionActivity` (`smali_classes4/.../refactor/postTransaction/viewmodel/PostTransactionActivity.smali`).
   - Triggers `BalanceAndRewardManager` balance cache refresh and persists new transaction server-side (retrievable via `StatementActivity` & `IndividualStatementActivity`).

---

## 2. Offline / Legacy Flow: `SendMoneyActivity`

- **File**: `smali_classes3/com/f1soft/esewa/user/activity/SendMoneyActivity.smali`
- **Layout**: `res/layout/activity_send_money.xml` (`ActivitySendMoneyBinding`)
- **Behavior**:
  - Uses product code `"BALTXN"` and `SmsShortCode` (`k()` method).
  - Supports phone contact selection (`z1(PhoneContact)`) and input validation (`ClearSubmitValidationMaterialDesign`).
  - Routes into `ConfirmationUtilKt.b` / `ConfirmationActivity` for offline SMS dispatch (`forOfflineMode`) when no internet connection is active.

---

## 3. Related Send / Transfer Modules

| Flow | Entry Activity / Package | Key Backend Endpoints (`APIFilter` / Retrofit) |
|---|---|---|
| **Secured Fund Transfer (Escrow)** | `SecuredFundTransferHistoryActivity`, `FundReleaseMiniStatementActivity`, `ComplainConfirmationActivity` | `/managed_ft`, `/managed_ft/pending/count`, `/managed_ft/send_money/list`, `/payments/initiate`, `/payments/transfer`, `/payments/dispute`, `/notify_sender` |
| **Digital Dakshina (Festive P2P)** | `DigitalDakshinaActivity` (`refactor/paymentforms/p2p/digitaldakshina/`) | `GET /daksina/daksina.json`, `GET /daksina/notes.json`, `POST /api/gprs/user/fund_transfer/validate` |
| **Request Money** | `RequestMoneyActivity`, `AcceptRequestMoneyActivity`, `RejectRequestMoneyActivity` | `/request_money/initiate_request`, `/request_money/transfer`, `/request_money/decline`, `/request_money/cancel`, `/request_money/list` |
| **Bank Transfer (Wallet → Bank)** | `BankTransferActivity` (`refactor/paymentforms/transfer/`) | `GET /api/gprs/user/bank_information/withdraw`, `POST /api/gprs/user/bank/withdraw/validate`, `POST /api/gprs/user/bank/withdraw/commission`, `/bank/withdraw/v2/secured` |
| **Inter-Wallet Fund Transfer** | `InterWalletDashboardActivity`, `InterWalletFundTransferActivity` | `GET /api/gprs/user/iwft/wallets`, `POST /api/gprs/user/iwft/transaction/book`, `POST /iwft/make_payment` |
