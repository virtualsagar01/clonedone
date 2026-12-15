package com.placeholder.wallet

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Menu, Help & Support, and Admin screens:
 * - MenuScreen: Profile card, Admin entry (admins only), Settings, persistent Permissions,
 *   Security (4-digit MPIN + Biometric), Help shortcuts, About, and explicit Logout.
 * - HelpScreen: Issue reporting banner, expandable FAQs, Grievance Officer info, live Support Tickets.
 * - AdminScreen: User enable/canLoad switches, Balance adjustment, Licence key generator with
 *   configurable expiration dates (1d/7d/30d/365d/Never), extend/revoke controls, and Telegram bot info.
 */

private data class MenuItem(
    val icon: Int,
    val title: String,
    val sub: String,
    val hasChevron: Boolean = false,
    val isPermissionSwitch: Boolean = false,
)

@Composable
fun MenuScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    val expFmt = remember { SimpleDateFormat("dd MMM, yyyy hh:mm a", Locale.US) }

    var showMpinDialog by remember { mutableStateOf(false) }
    var infoDialog by remember { mutableStateOf<Pair<String, String>?>(null) }

    val sections = remember(appName) {
        listOf(
            "My Accounts" to listOf(
                MenuItem(R.drawable.ic_nid, "NID Verification", "Update your NID Details"),
                MenuItem(R.drawable.ic_business_accounts, "Business Accounts", "View your associated business accounts"),
                MenuItem(R.drawable.ic_transaction_limits, "Transaction Limits", "View your transaction limits"),
                MenuItem(R.drawable.ic_devices, "Devices & Credentials", "Manage your devices, credentials & notification IDs"),
                MenuItem(R.drawable.ic_bank_accounts, "Bank Accounts", "Manage your saved and linked bank accounts"),
                MenuItem(R.drawable.ic_my_payments, "My Payments", "View your saved & scheduled payments"),
            ),
            "Settings" to listOf(
                MenuItem(R.drawable.ic_appearance, "Appearance", "Choose your preferred theme", hasChevron = true),
                MenuItem(R.drawable.ic_language, "Language", "Choose your preferred Language", hasChevron = true),
                MenuItem(R.drawable.ic_notifications, "Notifications", "Your wallet activity alerts"),
            ),
            "Permission" to listOf(
                MenuItem(R.drawable.ic_schedule_payment, "Schedule Payment", "Schedule your payment", isPermissionSwitch = true),
                MenuItem(R.drawable.ic_request_money, "Request Money", "Enable Request Money to receive money requests", isPermissionSwitch = true),
                MenuItem(R.drawable.ic_offline_payment, "Offline Payment", "Make offline payment using NFC or QR", isPermissionSwitch = true),
            ),
            "Security" to listOf(
                MenuItem(R.drawable.ic_change_mpin, "Change MPIN", "Change your MPIN"),
                MenuItem(R.drawable.ic_biometric, "Use Biometric", "Set biometrics for login, payment, or both"),
            ),
            "Help & FAQs" to listOf(
                MenuItem(R.drawable.ic_customer_support, "Customer Support", "Raise a ticket or view progress of your tickets"),
                MenuItem(R.drawable.ic_help_faq, "Help & FAQs", "FAQs regarding all generic queries"),
                MenuItem(R.drawable.ic_tariffs, "$appName Tariffs", "View the tariffs levied in all applicable services"),
                MenuItem(R.drawable.ic_cashpoint, "$appName Cashpoint", "View a map to find cashpoints near you"),
            ),
            "Offers & Campaigns" to listOf(
                MenuItem(R.drawable.ic_offers, "Offers & Promocodes", "View all offers & available promocodes"),
                MenuItem(R.drawable.ic_rewards, "Rewards", "View all rewards you've earned"),
            ),
            "About" to listOf(
                MenuItem(R.drawable.ic_contact_us, "Contact Us", "Have any queries? Contact us"),
                MenuItem(R.drawable.ic_about_us, "About Us", "Know about $appName"),
                MenuItem(R.drawable.ic_update, "Check for update", "Version: 1.0"),
            ),
        )
    }

    fun handleMenuTap(title: String) {
        when (title) {
            "Change MPIN" -> showMpinDialog = true
            "Use Biometric" -> {
                val next = !me.biometricEnabled
                vm.act { setBiometric(me.phone, next) }
                Toast.makeText(ctx, if (next) "Biometric quick confirm enabled" else "Biometric disabled", Toast.LENGTH_SHORT).show()
            }
            "Customer Support", "Help & FAQs" -> nav.tab(Route.Help)
            "Bank Accounts" -> infoDialog = "Bank Accounts" to if (me.linkedBanks.isEmpty()) {
                "No linked bank accounts yet. Use Load Money -> Link another account to add one."
            } else {
                "Linked Accounts:\n• " + me.linkedBanks.joinToString("\n• ")
            }
            "Transaction Limits" -> infoDialog = "Transaction Limits" to
                "Per Transaction Limit: NPR 25,000.00\nDaily Transfer Limit: NPR 100,000.00\nMonthly Limit: NPR 500,000.00"
            "Devices & Credentials" -> {
                val expLabel = me.licenceExpiresAt?.let { expFmt.format(Date(it)) } ?: "No Expiry"
                infoDialog = "Devices & Credentials" to
                    "Registered Mobile: ${me.phone}\nLicence Key: ${me.keyUsed}\nLicence Expiry: $expLabel\nPayment MPIN: ${if (me.mpin.isEmpty()) "Not Set" else "Set (4 digits)"}\nBiometric: ${if (me.biometricEnabled) "Enabled" else "Off"}"
            }
            "Rewards" -> infoDialog = "Rewards" to "Current Fonepoints balance: ${num(me.points)}\nTap Fonepoints on Home or Profile to update."
            "$appName Tariffs" -> infoDialog = "$appName Tariffs" to
                "Wallet to Wallet: Free\nLoad Via Card: Free (demo)\nBank Transfer: NPR 10.00 (waived on demo)"
            "About Us" -> infoDialog = "About $appName" to "$appName Offline Wallet Demo\nVersion 1.0\nAll data stored locally via WalletRepository."
            "Check for update" -> Toast.makeText(ctx, "You are on the latest version (1.0)", Toast.LENGTH_SHORT).show()
            else -> infoDialog = title to "$title is active on your account (${me.phone})."
        }
    }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar("Menu", null)
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = 24.dp),
        ) {
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Pal.Header)
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                ) {
                    Panel(containerColor = Pal.Card) {
                        Row(verticalAlignment = Alignment.Top) {
                            Avatar(me, 56.dp, showBorder = false)
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = me.name,
                                        color = Color.White,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 15.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f, fill = false),
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Row(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(Pal.BadgeGreenBg)
                                            .padding(horizontal = 8.dp, vertical = 2.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        AppIcon(R.drawable.ic_verified, size = 11.dp)
                                        Spacer(Modifier.width(3.dp))
                                        Text("Verified", color = Pal.BadgeGreenInk, fontSize = 10.sp)
                                    }
                                }
                                Text(me.phone, color = Pal.Ink, fontSize = 13.sp, modifier = Modifier.padding(top = 2.dp))
                                Spacer(Modifier.height(6.dp))
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                    AppIcon(R.drawable.ic_verified, size = 13.dp)
                                    Spacer(Modifier.width(4.dp))
                                    Text("Active", color = Pal.Green, fontSize = 12.sp, modifier = Modifier.weight(1f))
                                    Row(
                                        modifier = Modifier.clickable { nav.push(Route.Profile) },
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text("View Profile", color = Pal.Ink, fontSize = 12.sp)
                                        Spacer(Modifier.width(4.dp))
                                        AppIcon(R.drawable.ic_chevron_right, size = 14.dp)
                                    }
                                }
                                Spacer(Modifier.height(6.dp))
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    AppIcon(R.drawable.ic_point, size = 14.dp)
                                    Spacer(Modifier.width(6.dp))
                                    Text("Profile Assigned: $appName Point", color = Pal.Muted, fontSize = 12.sp)
                                }
                            }
                        }

                        HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 12.dp))

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { handleMenuTap("Business Accounts") },
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(
                                modifier = Modifier.size(22.dp).clip(CircleShape).background(Pal.Ink),
                                contentAlignment = Alignment.Center,
                            ) { AppIcon(R.drawable.ic_plus, size = 14.dp) }
                            Text(
                                text = "LINK BUSINESS ACCOUNT",
                                color = Pal.Ink,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium,
                                letterSpacing = 0.4.sp,
                                modifier = Modifier.weight(1f).padding(horizontal = 10.dp),
                            )
                            AppIcon(R.drawable.ic_logo, size = 18.dp)
                            Spacer(Modifier.width(6.dp))
                            AppIcon(R.drawable.ic_chevron_right, size = 14.dp)
                        }

                        HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 12.dp))

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { vm.act { setHideBalance(!vm.db.hideBalance) } },
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(
                                    text = if (vm.db.hideBalance) "NPR XXXX.XX" else money(me.balance),
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                                Text("Balance", color = Pal.Muted, fontSize = 11.sp)
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = if (vm.db.hideBalance) "XXXX.XX" else num(me.points),
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                                Text("Fonepoints", color = Pal.Muted, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }

            if (me.isAdmin) {
                item {
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp)
                            .background(Pal.Card)
                            .padding(horizontal = 16.dp, vertical = 4.dp),
                    ) {
                        MenuRow(
                            MenuItem(R.drawable.ic_admin, "Admin panel", "Licence keys, expiry dates, user access & balances", hasChevron = true),
                            switchState = null,
                        ) { nav.push(Route.Admin) }
                    }
                }
            }

            sections.forEach { (section, rows) ->
                item {
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .padding(top = 8.dp)
                            .background(Pal.Card)
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                    ) {
                        Text(section, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                items(rows) { r ->
                    val switchState = when {
                        r.isPermissionSwitch -> me.permissions[r.title] ?: (r.title == "Request Money")
                        r.title == "Use Biometric" -> me.biometricEnabled
                        else -> null
                    }
                    Box(Modifier.fillMaxWidth().background(Pal.Card).padding(horizontal = 16.dp)) {
                        MenuRow(r, switchState) {
                            if (r.isPermissionSwitch) {
                                val next = !(switchState ?: false)
                                vm.act { setPermission(me.phone, r.title, next) }
                            } else {
                                handleMenuTap(r.title)
                            }
                        }
                    }
                }
            }

            item {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp)
                        .background(Pal.Card)
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                ) {
                    MenuRow(
                        MenuItem(R.drawable.ic_logout, "Logout", "Log out from $appName account", hasChevron = true),
                        switchState = null,
                    ) {
                        vm.act { logout() }
                        vm.nav.toHome()
                    }
                }
            }
        }
    }

    if (showMpinDialog) {
        var pin by remember { mutableStateOf(me.mpin) }
        var err by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showMpinDialog = false },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            title = { Text("Transaction MPIN") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Enter a 4-digit MPIN to require confirmation on transfers, or clear to disable MPIN.",
                        color = Pal.Muted,
                        fontSize = 12.sp,
                    )
                    Field(
                        label = "4-digit MPIN",
                        value = pin,
                        onChange = { if (it.length <= 4) { pin = it.filter(Char::isDigit); err = "" } },
                        keyboard = KeyboardType.NumberPassword,
                    )
                    if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 12.sp)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    vm.act { setMpin(me.phone, pin) }
                        .onSuccess {
                            Toast.makeText(
                                ctx,
                                if (pin.isEmpty()) "MPIN disabled" else "MPIN updated",
                                Toast.LENGTH_SHORT,
                            ).show()
                            showMpinDialog = false
                        }
                        .onFailure { err = it.message ?: "Invalid MPIN" }
                }) { Text("Save", color = Pal.Green, fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { showMpinDialog = false }) { Text("Cancel", color = Pal.Muted) }
            },
        )
    }

    infoDialog?.let { (title, body) ->
        AlertDialog(
            onDismissRequest = { infoDialog = null },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            title = { Text(title) },
            text = { Text(body, color = Pal.Ink, fontSize = 13.sp, lineHeight = 19.sp) },
            confirmButton = {
                TextButton(onClick = { infoDialog = null }) { Text("OK", color = Pal.Green) }
            },
        )
    }
}

@Composable
private fun MenuRow(item: MenuItem, switchState: Boolean?, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AppIcon(item.icon, size = 26.dp)
        Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
            Text(item.title, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            Spacer(Modifier.height(2.dp))
            Text(item.sub, color = Pal.Muted, fontSize = 12.sp, lineHeight = 16.sp)
        }
        when {
            switchState != null -> Switch(
                checked = switchState,
                onCheckedChange = { onClick() },
                colors = SwitchDefaults.colors(
                    checkedThumbColor = Color.White,
                    checkedTrackColor = Pal.Green,
                    uncheckedThumbColor = Pal.Muted,
                    uncheckedTrackColor = Pal.Card2,
                ),
            )
            item.hasChevron -> AppIcon(R.drawable.ic_chevron_right, size = 16.dp)
        }
    }
}

@Composable
fun HelpScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    var expandedIdx by remember { mutableStateOf<Int?>(null) }
    var showAll by remember { mutableStateOf(false) }
    var showTicketDialog by remember { mutableStateOf(false) }
    val dateFmt = remember { SimpleDateFormat("dd MMM, hh:mm a", Locale.US) }

    val faqs = remember(appName) {
        listOf(
            "My $appName Account is Temporarily Blocked." to
                "If there is a log in attempt in your account with wrong MPIN, your ID will be temporarily blocked for security reasons. Ask your admin to verify.",
            "I am unable to send/receive SMS to reset my MPIN." to
                "Don't worry. Foremost, you have to make sure that you have access to the registered SIM number to reset your MPIN.",
            "How do I load money into my wallet?" to
                "Tap Load Money on the Home screen, choose Load Via Card (Domestic or International), enter an amount, and tap Check.",
        )
    }

    val myTickets = vm.db.tickets.filter { it.phone == me.phone }.reversed()

    Box(Modifier.fillMaxSize().background(Pal.Bg)) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
        ) {
            TopBar("Help and Support", null)

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Pal.Header)
                    .padding(horizontal = 16.dp, vertical = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f).padding(end = 12.dp)) {
                    Text("Report issues with a tap!", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Now you can easily report issues with any transaction. Just go to the Statement, and press the \"Raise Issue\" button below the transaction details.",
                        color = Pal.Muted,
                        fontSize = 12.sp,
                        lineHeight = 17.sp,
                    )
                }
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Pal.Green)
                        .clickable { nav.tab(Route.Statement) },
                    contentAlignment = Alignment.Center,
                ) { AppIcon(R.drawable.ic_raise_issue, size = 24.dp) }
            }

            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (myTickets.isNotEmpty()) {
                    Panel {
                        Text("Your Support Tickets", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Spacer(Modifier.height(10.dp))
                        myTickets.forEachIndexed { idx, tk ->
                            Column(Modifier.padding(vertical = 4.dp)) {
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                    Text("${tk.id} • ${tk.category}", color = Pal.Green, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                    Text(tk.status, color = Pal.Ink, fontSize = 11.sp)
                                }
                                Text(tk.message, color = Pal.Ink, fontSize = 13.sp)
                                Text("Txn: ${tk.txnId}  •  ${dateFmt.format(Date(tk.ts))}", color = Pal.Muted, fontSize = 11.sp)
                            }
                            if (idx < myTickets.lastIndex) HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 6.dp))
                        }
                    }
                }

                Panel {
                    Text("Help & FAQs", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(14.dp))
                    val visibleFaqs = if (showAll) faqs else faqs.take(2)
                    visibleFaqs.forEachIndexed { index, (q, a) ->
                        Row(Modifier.fillMaxWidth().padding(bottom = 14.dp), verticalAlignment = Alignment.Top) {
                            AppIcon(R.drawable.ic_faq_bubble, size = 34.dp)
                            Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                Text(q, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = a,
                                    color = Pal.Muted,
                                    fontSize = 12.sp,
                                    lineHeight = 17.sp,
                                    maxLines = if (expandedIdx == index) 10 else 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Spacer(Modifier.height(6.dp))
                                Text(
                                    text = if (expandedIdx == index) "HIDE DETAILS" else "VIEW DETAILS",
                                    color = Pal.Green,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.clickable {
                                        expandedIdx = if (expandedIdx == index) null else index
                                    },
                                )
                            }
                        }
                    }
                    HorizontalDivider(color = Pal.Line)
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = if (showAll) "SHOW LESS" else "VIEW ALL",
                        color = Pal.Green,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier
                            .align(Alignment.CenterHorizontally)
                            .clickable { showAll = !showAll },
                    )
                }

                Panel {
                    Text("Grievance Officer", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(6.dp))
                    Text("Bijay Rai", color = Pal.Ink, fontSize = 12.sp)
                    Spacer(Modifier.height(4.dp))
                    Row { Text("Contact: ", color = Pal.Muted, fontSize = 12.sp); Text("015970121", color = Pal.Green, fontSize = 12.sp) }
                    Row { Text("Email: ", color = Pal.Muted, fontSize = 12.sp); Text("csd@${appName.lowercase()}.com.np", color = Pal.Green, fontSize = 12.sp) }
                    Row { Text("Customer Support: ", color = Pal.Muted, fontSize = 12.sp); Text("16600102121", color = Pal.Green, fontSize = 12.sp) }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "If you are not satisfied with the resolution provided by Customer Care, please contact the Grievance Officer.",
                        color = Pal.Muted,
                        fontSize = 11.sp,
                        lineHeight = 15.sp,
                    )
                }

                Spacer(Modifier.height(54.dp))
            }
        }

        Row(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(16.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(Pal.Green)
                .clickable { showTicketDialog = true }
                .padding(horizontal = 18.dp, vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AppIcon(R.drawable.ic_get_support, size = 18.dp)
            Spacer(Modifier.width(8.dp))
            Text("GET SUPPORT", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold)
        }
    }

    if (showTicketDialog) {
        RaiseIssueDialog(
            txnId = "GENERAL",
            onSubmit = { category, msg ->
                val ticket = vm.act { raiseIssue(me.phone, "GENERAL", category, msg) }
                Toast.makeText(ctx, "Ticket ${ticket.id} created", Toast.LENGTH_SHORT).show()
                showTicketDialog = false
            },
            onClose = { showTicketDialog = false },
        )
    }
}

@Composable
fun AdminScreen(vm: WalletViewModel, nav: Nav) {
    val ctx = LocalContext.current
    var balanceEditUser by remember { mutableStateOf<User?>(null) }
    var selectedValidDays by remember { mutableStateOf<Int?>(30) }
    val expFmt = remember { SimpleDateFormat("dd MMM, yyyy", Locale.US) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("Admin panel", { nav.pop() })
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Users", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
            vm.db.users.forEach { u ->
                val expired = u.isLicenceExpired(vm.db.keys)
                Panel {
                    Text(u.name + if (u.isAdmin) "  (admin)" else "", color = Color.White, fontWeight = FontWeight.SemiBold)
                    Text(
                        text = "${u.phone}  •  ${money(u.balance)}" + if (expired) "  •  EXPIRED" else "",
                        color = if (expired) Pal.Red else Pal.Muted,
                        fontSize = 12.sp,
                    )
                    Spacer(Modifier.height(6.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("App enabled", color = Pal.Ink, modifier = Modifier.weight(1f))
                        Switch(
                            checked = u.enabled,
                            onCheckedChange = { vm.act { setUserEnabled(u.phone, it) } },
                            colors = SwitchDefaults.colors(checkedTrackColor = Pal.Green),
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Can load money", color = Pal.Ink, modifier = Modifier.weight(1f))
                        Switch(
                            checked = u.canLoad,
                            onCheckedChange = { vm.act { setUserCanLoad(u.phone, it) } },
                            colors = SwitchDefaults.colors(checkedTrackColor = Pal.Green),
                        )
                    }
                    TextButton(onClick = { balanceEditUser = u }) {
                        Text("Adjust Balance", color = Pal.Green, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            Text("Licence keys & Expiry", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp, modifier = Modifier.padding(top = 8.dp))

            // Expiry duration selector chips for newly generated keys
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf(1 to "1 Day", 7 to "7 Days", 30 to "30 Days", 365 to "1 Year", null to "No Expiry").forEach { (days, label) ->
                    val selected = selectedValidDays == days
                    Text(
                        text = label,
                        color = if (selected) Color.White else Pal.Muted,
                        fontSize = 12.sp,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (selected) Pal.Green else Pal.Card2)
                            .border(1.dp, if (selected) Pal.Green else Pal.Line, RoundedCornerShape(8.dp))
                            .clickable { selectedValidDays = days }
                            .padding(horizontal = 12.dp, vertical = 7.dp),
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                GhostButton("New key (load)", Modifier.weight(1f)) { vm.act { createKey(true, selectedValidDays) } }
                GhostButton("New key (no load)", Modifier.weight(1f)) { vm.act { createKey(false, selectedValidDays) } }
            }

            NoticeBanner(
                "Telegram Bot tokens (`TG1-...`) generated by `telegram_bot/bot.py` with expiry dates are also validated automatically on login.",
            )

            vm.db.keys.forEach { k ->
                val isExp = k.isExpired()
                val expText = k.expiresAt?.let { expFmt.format(Date(it)) } ?: "Never"
                Panel(onClick = { copyToClipboard(ctx, "Licence key", k.key) }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(k.key, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(
                                text = (when {
                                    !k.active -> "Revoked"
                                    isExp -> "EXPIRED"
                                    k.usedBy != null -> "Used by ${k.usedBy}"
                                    else -> "Unused (tap to copy)"
                                }) +
                                    (if (k.canLoad) "  •  can load" else "") +
                                    (if (k.isAdmin) "  •  admin" else "") +
                                    "  •  ${k.issuedVia}",
                                color = if (isExp || !k.active) Pal.Red else Pal.Muted,
                                fontSize = 12.sp,
                            )
                            Text("Expires: $expText", color = Pal.Muted, fontSize = 11.sp)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            if (k.expiresAt != null && !k.isAdmin) {
                                TextButton(onClick = { vm.act { extendKey(k.key, 30) } }) {
                                    Text("+30d", color = Pal.Green, fontSize = 12.sp)
                                }
                            }
                            if (k.active) {
                                TextButton(onClick = { vm.act { revokeKey(k.key) } }) {
                                    Text("Revoke", color = Pal.Red, fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    balanceEditUser?.let { targetUser ->
        var balText by remember(targetUser) { mutableStateOf(targetUser.balance.toString()) }
        AlertDialog(
            onDismissRequest = { balanceEditUser = null },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            title = { Text("Adjust Balance (${targetUser.name})") },
            text = {
                Field(
                    label = "New Balance (NPR)",
                    value = balText,
                    onChange = { balText = it.filter { c -> c.isDigit() || c == '.' } },
                    keyboard = KeyboardType.Decimal,
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    vm.act { setUserBalance(targetUser.phone, balText.toDoubleOrNull() ?: targetUser.balance) }
                    balanceEditUser = null
                }) { Text("Save", color = Pal.Green, fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { balanceEditUser = null }) { Text("Cancel", color = Pal.Muted) }
            },
        )
    }
}
