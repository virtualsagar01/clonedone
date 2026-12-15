# 06 — Statements, Transaction History & Receipts

## 1. Overview

Statements and transaction history are implemented with real backend APIs, multi-criteria filtering, individual receipt views, PFM expense categorization, and PDF/Excel document generation. Transaction history is **fetched dynamically from remote APIs** (not seeded from local mock JSON).

---

## 2. Main Statement History (`StatementActivity`)

- **Activity**: `com.f1soft.esewa.user.gprs.activity.statement.ui.StatementActivity` (`res/layout/activity_statement.xml`)
- **ViewModel & Data Layer**:
  - `StatementViewModel`
  - `StatementRepo`
  - `StatementNetworkCaller`
  - `StatmentModuleKt` (Koin DI)
- **Filtering (`StatementFilterFragment` & `GenericFilterActivity`)**:
  - Layout: `res/layout/bottomsheet_statement_new_filter.xml`
  - Filter Categories (`FilterOptionsAdapter`, `FilterOptionsBean`):
    - `FILTER_CHANNEL_LIST` (App, Web, SMS, etc.)
    - `FILTER_DEBIT_CREDIT_LIST` (Dr / Cr)
    - `FILTER_QUICK_TRANSACTION_LIST`
    - `FILTER_STATUS_LIST` (`COMPLETE`, `PENDING`, `AMBIGUOUS`, `CANCELLED`)
    - Date range selection + Search (`DebounceTime`)
- **Export / Download (`menu_pdf.xml`, `menu_excel.xml`)**:
  - Excel statement download: `/transactions/excel/new` (`APIFilter`)
  - Centralized PDF statement/receipt: `/api/gprs/user/transactions/{transaction_code}/centralizedPdf` (rendered/handled with bundled `libpdfium.cr.so` & `libpdfiumandroid.so`).

---

## 3. Individual Transaction Details & Receipts (`IndividualStatementActivity`)

- **Activity**: `com.f1soft.esewa.refactor.mf.individualstatement.ui.IndividualStatementActivity` (`res/layout/activity_individual_statement.xml`)
- **Supporting Modules**: `refactor/mf/individualstatement/*` + `refactor/commons/individualstatement/*` (`StatementManagerImpl`, `IndividualStatementRepoImpl`, `IndividualStatementService`).
- **Capabilities**:
  - Fetches detailed receipt metadata (`GET /api/gprs/user/transactions/{transaction_code}/new`)
  - Downloads centralized PDF (`GET /api/gprs/user/transactions/{transaction_code}/centralizedPdf`)
  - Specialized ticket/booking detail fetches:
    - Domestic Airlines (`GET /api/gprs/user/transactions/{transaction_code}/airline/v2`)
    - International Airlines (`GET /api/gprs/user/transactions/{transaction_code}/intl_airline`)
    - Events SDK (`GET /api/gprs/user/transactions/{transaction_code}/eventSdkUrl`)
    - Patake (`GET /api/gprs/user/patake/payment/statement`)
  - **PFM Expense Tagging**: `SelectPfmCategoriesAdapter` links transactions to Finance Manager categories (`POST /api/gprs/user/pfm/transaction/categories`).
  - **Mini-App / Merchant Card Redirection**: Renders merchant action cards (`mini_app_redirect_url`, `miniapp_card_title`, etc.) and respects `statement/blacklist.json` & `statement/statement_message.json`.

---

## 4. Specialized Statement Screens

| Module | Activity | Purpose |
|---|---|---|
| **Secured Fund Transfer** | `SecuredFundTransferHistoryActivity`, `FundReleaseMiniStatementActivity` | Track escrowed P2P transfers, release funds, or raise disputes |
| **Card Load** | `CardLoadStatementActivity` | View card-based wallet load history |
| **Domestic Airlines** | `AirlinesStatementActivity`, `FlightStatementActivity` | Flight booking statements & PayCircle bill-split integration (`navigateToBillSplit`) |
| **Cable Car** | `CableCarStatementActivity` | Cable car ticket history & PDF receipts |
| **Finance Manager** | `FmStatementActivity`, `SpendingTransactionsActivity` | Categorized income/expense statements |
| **Savings** | `SavingsStatementActivity` | SAYP / General Saving passbook statements |
| **Merchant Portal** | `MerchantTransactionsActivity`, `MerchantTxnSummaryActivity` | Linked merchant mini-statements (`api/gprs/user/linked_merchant/mini_statement`, `statement_details`) |
| **Organization / Agent** | `ServiceTransactionReportActivity`, `CommissionReportActivity` | Agent transaction & commission Excel/API reports (`/transaction_report`, `/commission_report`) |
