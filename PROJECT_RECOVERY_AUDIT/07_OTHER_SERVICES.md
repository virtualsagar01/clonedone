# 07 — Other Application Services & Subsystems

Beyond Wallet, Send Money, QR, Load Money, and Statements, the recovered codebase implements a full-scale super-app ecosystem across the following verified modules:

---

## 1. Telecom, Utilities & Recurring Bills
- **Mobile Top-Up & Data Packs**: `DirectTopUpActivity` (`refactor/paymentforms/topup/`), `OldDirectTopupActivity`, `BaseTopUpAndDataPackRetrofitApiService`, `DataPackFormApiService` — caches plans in Room (`DataPackDetailDao`, `DirectTopUpProductDetailDao`) and fetches `/direct_topup/topup_v1.json`, `/datapack/datapack_v1.json`.
- **Electricity (NEA & Butwal Power)**: `NeaEnquiryActivityNew`, `NeaSecondStepActivityNew`, legacy `NeaEnquiryActivity`, `ButwalPowerComEnquiryActivity` — bundled counters in `assets/nea/counters.json` + Room `NeaCountersDao` + `/api/gprs/user/mi`.
- **Water (Khanepani & KUKL)**: `KhanepaniPaymentEnquiryActivity`, `KUKLInquiryActivity` — bundled counters in `assets/khanepani/counters.json`, `sanstha_counters.json` + Room `KhanepaniCountersDao`.
- **ISPs & TV**: `NtInternetPaymentActivity`, `WorldLinkNewSecondStepActivity`, `SubisuInquiry`, `PalsNetInquiryActivity`, `WifiNepalV2SecondStepActivity`, `SkyPaymentEnquiry`, `WebSurferPaymentEnquiry`, `ClassicTechSecondStepActivity`, `VianetSecondStepActivity`, `ArrownetSecondStepActivity`, `TechmindsSecondStepActivity`, `DishHomePaymentActivity`, `DishHomePpvActivity`, `MeroTVPaymentActivity`, `ClearTvPaymentActivity`, `SkycomTvInquiryActivity`, `SimTVSecondStepActivity`, `MaxTvSecondStepActivity`, `IflixPaymentActivity`.
- **Saved / Scheduled Payments**: `MyPaymentActivity`, `SavePaymentServicesActivity`, `SchedulingPermissionActivity` (`/saved_payment/v1`, `/schedule_payments/{id}/remove`).

## 2. Travel, Airlines, Bus, Hotels & Attractions
- **Domestic Airlines**: `SearchFlightActivity`, `AvailableFlightActivity`, `PassengerDetailsActivity`, `ConfirmationAirlinesActivity`, `ManageBookingBaseActivity`, `InitiateRescheduleActivity`, `FlightStatusActivity` (`SectorsDao` in Room).
- **International Airlines**: `com.esewa.dynamicintlairlinesenhanced` (`FlightSearchActivity`, `FlightListActivity`, `FlightReviewActivity`, `PassengerActivity`, `FlightConfirmationActivity`, `RestApiService`).
- **BusSewa (Kotlin Multiplatform + Jetpack Compose)**: `BusSewaSdkLoaderActivity` → `com.diyalotech.kmpbussewasdk.BusSewaActivity` (multi-screen Compose UI with skeleton loaders).
- **Hotels V2**: `EsewaHotelsV2CoordinatorActivity`, `com.esewa.ett.hotel.*`.
- **Cable Car, Parks & Zoo**: `CableCarBookingActivity`, `ParkIntegrationDashboardActivity`, `CentralZooInquiryActivity`, `TrainLoaderActivity`.

## 3. Financial Services: PFM, Savings, SIP & Loans
- **Finance Manager (PFM)**: `FmDashboardActivity`, `FmOnboardingActivity`, `FmBudgetActivity`, `FmCategoryActivity`, `FmEntryFormActivity`, `FmIncomeListActivity` (`19` endpoints in `FinanceManagerApiService`).
- **eSewa Savings (SAYP & General Saving)**: `SavingOnboardingActivity`, `SavingDashboardActivity`, `SavingPlansActivity`, `SavingSAYPFormActivity`, `SavingGSFormActivity`, `SavingDetailsActivity` (`19` endpoints in `SavingApiService`).
- **Kumari SIP & Mutual Funds**: `KumariSipInquiryActivity`, `KumariSipRegistrationActivity`, `KumariSipPaymentActivity`, `MutualFundInquiryActivity`, `SipSecondStepActivity`, `UnitPurchaseSecondStepActivity`.
- **FinHub & Loan Subscriptions**: `FinhubDashboardActivity`, `FinhubLoanAmountEntryActivity`, `FinhubEmiListSpecificationActivity`, `FinhubActiveLoanSettlementActivity`, `CommonLoanSubscriptionActivity`, `ImeInsuranceLoanInquiryActivity`, `DarshanTechLoanInquiryActivity`, `JyotiLifeLoanRepaymentSecondStepActivity`, `RrVendorLifeLoanRepaymentInquiryActivity`, `JeevanBikashSecondStepActivity`, `GIMELaghubittaSSLSecondStepActivity`.

## 4. Insurance, Healthcare & Government Payments
- **eSewa HealthCare & Health Insurance**: `EsewaHealthCareHomeActivity`, `EsewaCareSelfInquiryActivity`, `EsewaLifeCareSelfInquiryActivity`, `EsewaHiBaseActivity`, `EsewaHiClaimActivity`, `EsewaHiECardActivity` (`11` endpoints in `EsewaHealthCareApiService`).
- **Property & Micro/Life Insurance**: `PropertyInsuranceBaseActivity` (Tayar Nepal), `MicroLifeInquiryActivity`, `BeemaSamitiInquiryActivity`, `HGIActivity`, `HGIMicroInsuranceActivity`, `HgiRenewalEnquiryActivity`, `JyotiLifeInsuranceEnquiry`, `SanimaLifeConfirmation`, `DarshanTechInsuranceInquiryActivity`, `PremierInsurancePaymentActivity`, `PrudentialInsurancePaymentActivity`, `SiddharthaInsurancePaymentActivity`.
- **Hospitals & Healthcare**: `Cogent` hospital appointments (`/cogent_health/*`), `SukrarajHospitalEnquiryActivity`, `MentalHospitalActivity`.
- **Government, Traffic, Tax & Capital Markets**: `VRSInquiryActivity`, `VehicleInsuranceInquiryActivity`, `VehicleRegistrationActivity`, `PatakeVehicleInformationActivity`, `NTagInquiryActivity` (toll), `DOFEEnquiryActivity`, `LoksewaSecondStepActivity`, `SecondStepSoftechActivity`, `CitInquiryActivity`, `MeroShareDematRenewInquiryActivity`, `TmsInquiryActivity` (NEPSE broker collateral & bills).

## 5. Social & Lifestyle: PayCircle, Flutter SDKs, Voting, Calendar
- **PayCircle (`com.esewa.paycircle.*`)**: 20 dedicated Activities and `66` Retrofit endpoints in `PcApiService` supporting onboarding, usernames, friends list, group creation, bill splitting (`PcBillSplitMainActivity`), payment requests, comments, reactions, and animated gifts.
- **Embedded Flutter SDKs**:
  - `FlutterLifestyleSdkLoaderActivity` → `FlutterLifestyleSdkHostActivity` (Movies, Events, Reservations via `libapp.so` & `assets/flutter_assets/`).
  - `FlutterFonepointsSdkLoaderActivity` → `FonepointsSdkHostActivity` (`FonepointOnboardingActivity`, `FonepointTermsAndConditionsActivity`).
- **Voting & Entertainment**: `NewNepalIdolActivity`, `NepalIdolActivity`, `NIVoucherCodeActivity`, `ComedyChampionActivity`, `TicketListActivity` (`sag`).
- **Calendar & Home Screen Widgets**: `CeDashboardActivity`, `CeScheduleActivity`, `CeSearchActivity` (`EventRemindersDao` + 4 Calendar AppWidget services + `EsewaBalanceWidgetProvider` + `OnlineSearchWidgetProvider`).

## 6. KYC, Identity, Support, Assistant, Remittance & Merchant
- **KYC & Minor Approval**: `KycMainActivity` (`19` endpoints in `KycApiService`), `LivenessValidationActivity` (MLKit face detection models in `assets/models_bundled/` & `libface_detector_v2_jni.so`), `DuplicateIdCorrectionMainActivity`, `MinLinkParentActivity` / `MinLinkMinorActivity`.
- **Customer Support & Chatbot Assistant**: `SupportIssueDashboardActivity`, `SupportIssueCreateActivity`, `SupportIssueHistoryActivity`, `SupportIssueDetailsActivity` (`11` endpoints in `SupportIssueApiService`), plus `EsewaAssistantActivity` (live/bot chat UI with `chatbot_text_loading.json` & EVA gateway `https://eva-gw.esewa.com.np`).
- **Remittance**: `RemitReceiveUserInquiryActivity`, `RemitAgentsActivity`, `CityExpressTransactionActivity`, `WUPickupFormActivity`, `NicAsiaRemitPickupEnquiry`.
- **Referrals, Offers & Rewards**: `ReferralActivity`, `ContactSyncReferralActivity`, `AcceptReferralActivity`, `PromocodeQrActivity`.
- **Merchant & Agent Ecosystem**: `com.esewa.dynamicmerchant.*` (`10` activities), `EsewaMerchantLinkActivity`, `BusinessQRInfoActivity`, `organization/zone/*` agent & SIM management.
- **Settings, Devices & Consent**: `MyProfileActivity`, `MySettingsActivity`, `MyDevicesAndCredentialsActivity`, `FeatureConsentApiService`, `MiniAppWebViewActivity` (dynamic mini-apps + OCR insurance doc validation `/api/ocr/mini_app/document/insurance_document_validation`).
