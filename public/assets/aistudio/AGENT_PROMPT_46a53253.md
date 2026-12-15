# Prompt for the AI coding agent

Copy everything below into your AI coding agent. Attach: (1) the PDF of 30 labeled screenshots (or the 30 images), (2) the `WalletApp.zip` starter project, (3) your icon files named as in `ICON_LIST.md`.

---

You are a senior Android engineer and UI designer. I'm attaching:
1. A PDF with 30 screenshots of a wallet app (the look is inspired by eSewa). Each page is one screen with its file name written underneath.
2. A starter Android project (Kotlin, Jetpack Compose) called WalletApp. It is an UNTESTED skeleton: it has never been compiled, and its screens only roughly resemble the screenshots.
3. A folder of icon files (Android vector drawables or images). `ICON_LIST.md` lists the file names and where each icon is used.

Your job is to turn the starter into an Android app that matches the screenshots exactly, with the features and decisions below.

## Golden rule: do not invent anything
- Build ONLY what is in the screenshots and in the "Owner decisions" list below.
- If something is missing, unclear or contradictory, STOP and ask me. Do not guess, do not add features, do not fill gaps with your own ideas.
- If a screenshot is too small or blurry to read, tell me instead of guessing.
- Do not claim anything works unless you built it and tested it. If you could not compile or run it, say so.

## Phase 1: study (no code yet)
Look at all 30 pages one by one and give me:
1. One line per screen saying what it shows and does (use the file names).
2. The exact design values: colours (hex), fonts, sizes, corner radii, spacing, card styles. The colours in `Theme.kt` are rough estimates; sample the real ones from the screenshots.
3. A map of how the screens link together, with every uncertain link marked.
4. What the starter project already has, and what differs from the screenshots (list the differences).
5. Your questions for me (see "Open questions"). Ask them in small groups (maximum 5 per message).
Wait for my "go ahead" before writing code.

## Screens (grouped from file names)
- Home: homepage-1balance, homepage-1-hidebalance, homepage2-scroll, homepage-3-scroll
- Menu: menupreview, menupreview-2, menupreview-3, mrenu-preview-4
- Send money flow: sendmoneypage, sendmoney-recommandation, sendmoneycoinform, fullsendmoney, sendmoney-laststeppasswordmpin, successfulsendmoney, sendmoneystatement
- Receive and QR: qrshowown, scanqrfunctional, usershow,usingqr, receivemoney-2scroll, moneyreceivestatement
- Load money: loadmoneypage, loadviacardpage, domesticcard, domesticcard-banklist, internationalcard
- Statements: statementpage-sane, paymentstatement-1
- Profile: profilepreview, profilepreview-balancetoggle
- Help: helpandsupportpic

## Owner decisions (these are final)
1. **Activation and login:** the user enters their mobile number and a licence key. There is no MPIN or password at login. The admin controls the licence keys and whether the app works for each user (the admin can switch a user's access off).
2. **Home page:** Send Money opens the Send Money page. Bank Transfer opens the same kind of page as Send Money, with a way to choose the bank and to enter an account number or phone number. The sections below the quick actions (Utility & Bill Payments, Travels & Ticketing, Insurance and the rest) are shown as drawn but do nothing when tapped. The top icons (search, bell, chatbot) are placeholders that do nothing.
3. **Reward points (Fonepoints):** the chip beside the balance looks like the screenshot and its value is editable.
4. **Menu:** the More button opens a menu with the options shown in the menu screenshots.
5. **QR:** QR payment has priority in the app (see open question 1). The scan screen offers the QR options. After a scan, the app detects how many fields the QR contains and shows all of them: name, number, bank name or wallet name, and for a merchant the merchant name and merchant code. "My QR" shows the user's name and number and the QR contains that info (and other info), which a scan uses as the receiver details.
6. **Profile:** tapping the profile icon opens the profile page. The user can edit name, photo, number and other details.
7. **Load Money:** the amount is added with no verification, only for users who have a licence key. Domestic card (with the bank list) and international card, as in the screenshots. Any card details are accepted.
8. **Statement and everything else** works the normal way, like the real app: sent and received statements, payment statement, transaction detail, success page.
9. **Balance toggle:** the eye toggle works on every screen that shows the balance and stays consistent between screens.
10. **Responsive:** fully responsive. Use dp and sp, and make layouts adapt from small phones (about 320dp wide) to large phones and tablets. Nothing may overflow or clip, and long names and large balances must still fit.
11. **Placeholder name:** the app name is "eSewa" as a placeholder, kept in ONE place (`strings.xml`, `app_name`) so I can change it later. Any brand text copied from the screenshots (for example "eSewa Tariffs", "eSewa ID") must use that placeholder, not a hard-coded brand.
12. **Local data first:** all data is stored on the phone now. I will build my own backend later, so every data call goes through the `WalletRepository` interface (the starter has `LocalWalletRepository`). Do NOT build a backend. Keep screens free of data logic.
13. **Icons:** I will supply the icon files with the names in `ICON_LIST.md`. Use them through `AppIcon(R.drawable.ic_xxx)`. Do not copy files from eSewa's real app or from any decompiled APK. If you need an icon that is not on the list, ask me; do not draw one yourself.

## Open questions (ask me; do NOT decide these yourself)
1. "QR payment should have priority": does this mean the big round QR button in the bottom bar, QR shown first in Send Money, or something else?
2. "Only for the first user": what does this mean for activation? Is the first user the admin? How are licence keys given to the other users?
3. The send flow screenshot has an MPIN confirmation sheet, but login has no MPIN. Keep a confirm step, replace it, or remove it? (The starter has a plain Confirm button.)
4. Does the licence key also decide who can load money? (The starter lets the admin set "can load" per key and per user.)
5. Who edits the reward points, and where? (The starter lets the user tap the chip.)
6. Remittance on the home page: what should it do?
7. What should each Menu item do when tapped? (The starter does nothing, except Logout and Admin panel.) Where should the Admin panel entry live? (The starter puts it in the Menu, for admins only.)
8. Which "other details" can be edited in the profile? (The starter has email and address.)
9. Load Money page: should Internet Banking, Cash Points and "Link another account" exist, and what should they do?
10. Send Money: keep the Mobile Number / Email Address tabs, the escrow ("Secure Your Fund Transfer") toggle, "Split payment with friends?" and "Raise issue"? What does each do?
11. Send Money purposes: some labels are cut off in the screenshot. What is the exact list?
12. Statement: should search, filter, and share/export (Excel/PDF) work, or just be shown?
13. QR scanner: the screenshot has a custom camera screen (zoom 1X/2/3, flash, add QR from gallery, My QR / Favorite QR tabs). The starter uses Google's built-in scanner. Build the custom screen? Should Favorite QR work?
14. What exactly goes inside the QR code besides name and number? Should the app also read QR codes from other banks or wallets, or only its own?
15. Merchants: can a user become a merchant (merchant name and code)? Where is that set up, and by whom?
16. Home page banners and sections that are only in the scrolled screenshots (Agent Services, Featured Services, Merchant Spotlight, Financial Payments, Loan & Investment, hotel and flight ads): show them display-only, or leave them out?
17. Language: English, Nepali or both?
18. Tech choices: keep Kotlin + Jetpack Compose and minSdk 29?

## Technical rules
- Keep the project structure: one screen per composable, shared theme in `Theme.kt`, shared components in `Components.kt`, data in `Repository.kt`.
- The QR content format is JSON (see `parseQr` in `Utils.kt`); the scan result screen lists every key it finds, so extra fields show up automatically.
- Open the project in Android Studio (Hedgehog or newer) and build it. Fix any compile errors in the starter first, and tell me what you changed.
- Money is `Double` in the starter. Tell me if you want to change that to integer paisa for exactness; ask before changing it.

## Finishing
Before you say you are done, compare each of the 30 screenshots with your result and list every difference you could not match, and why. Do not hide gaps.

Start with Phase 1 now.
