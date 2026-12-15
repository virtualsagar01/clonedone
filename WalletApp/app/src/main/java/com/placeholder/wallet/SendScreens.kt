package com.placeholder.wallet

import android.app.Activity
import android.content.Intent
import android.provider.ContactsContract
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Send Money & Bank Transfer flow:
 * 1. SendScreen: Choose recipient (Mobile/Email/Recent/Contact Picker or Bank Transfer details)
 * 2. SendAmountScreen: Custom 3x4 keypad + eScrow toggle (matches usershow,usingqr.png)
 * 3. SendDetailsScreen: Editable amount + 2-col Purpose radio cards + Remarks (fullsendmoney.png)
 * 4. ConfirmScreen: Notice + Summary + Confirm CTA + optional 4-digit MPIN sheet (sendmoneycoinform / mpin)
 * 5. SuccessScreen: Receipt summary + copyable Transaction Code + PDF export + Split payment
 */

@Composable
fun SendScreen(vm: WalletViewModel, me: User, bank: Boolean, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    var tab by remember { mutableIntStateOf(0) } // 0 = Mobile Number, 1 = Email Address
    var phone by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var bankName by remember { mutableStateOf("") }
    var account by remember { mutableStateOf("") }
    var holder by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }
    var pickBank by remember { mutableStateOf(false) }
    var showEscrowHistory by remember { mutableStateOf(false) }

    // Contact picker returns a URI without requiring READ_CONTACTS permission
    val contactLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        if (res.resultCode == Activity.RESULT_OK) {
            res.data?.data?.let { uri ->
                readPickedPhone(ctx, uri)?.let { picked ->
                    phone = picked
                    err = ""
                }
            }
        }
    }

    val recent = vm.db.txns
        .filter { it.fromPhone == me.phone && it.kind == Kind.WALLET }
        .reversed()
        .distinctBy { it.toRef }
        .take(5)

    Box(Modifier.fillMaxSize().background(Pal.Bg)) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
        ) {
            TopBar(if (bank) "Bank Transfer" else "Send Money", { nav.pop() }) {
                AppIcon(R.drawable.ic_info, Modifier.padding(12.dp), size = 22.dp)
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Pal.Header)
                    .padding(horizontal = 16.dp, vertical = 12.dp),
            ) {
                BalanceCard(vm, me)
            }

            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                if (!bank && recent.isNotEmpty()) {
                    Panel {
                        Text("Recent Fund Transfers", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            recent.forEach { t ->
                                Column(
                                    modifier = Modifier
                                        .widthIn(min = 104.dp, max = 145.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(Pal.Card2)
                                        .border(0.8.dp, Pal.Line, RoundedCornerShape(10.dp))
                                        .clickable {
                                            nav.push(Route.SendAmount(Target(Kind.WALLET, t.toName, t.toRef)))
                                        }
                                        .padding(10.dp),
                                ) {
                                    Text(
                                        text = t.toName,
                                        color = Color.White,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Medium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Spacer(Modifier.height(2.dp))
                                    Text(money(t.amount), color = Pal.Muted, fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }

                Panel {
                    if (bank) {
                        PickerField("Bank", bankName.ifEmpty { "Select bank" }) { pickBank = true }
                        Spacer(Modifier.height(12.dp))
                        Field("Account number / phone number", account, { account = it; err = "" }, keyboard = KeyboardType.Number)
                        Spacer(Modifier.height(12.dp))
                        Field("Account holder name", holder, { holder = it; err = "" })
                    } else {
                        Row(Modifier.fillMaxWidth()) {
                            listOf(
                                Triple(0, R.drawable.ic_mobile_tab, "Mobile Number"),
                                Triple(1, R.drawable.ic_email_tab, "Email Address"),
                            ).forEach { (idx, icon, label) ->
                                val selected = tab == idx
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clickable { tab = idx; err = "" },
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                ) {
                                    Row(
                                        modifier = Modifier.padding(vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        AppIcon(icon, size = 18.dp)
                                        Spacer(Modifier.width(6.dp))
                                        Text(
                                            text = label,
                                            color = if (selected) Pal.Green else Pal.Ink,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.Medium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                    Box(
                                        Modifier
                                            .fillMaxWidth()
                                            .height(2.dp)
                                            .background(if (selected) Pal.Green else Pal.Line),
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(14.dp))
                        Text("$appName ID", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Spacer(Modifier.height(6.dp))
                        if (tab == 0) {
                            Field(
                                label = "Mobile Number",
                                value = phone,
                                onChange = { phone = it.filter(Char::isDigit); err = "" },
                                keyboard = KeyboardType.Phone,
                                trailingIcon = {
                                    IconButton(onClick = {
                                        val intent = Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI)
                                        contactLauncher.launch(intent)
                                    }) {
                                        AppIcon(R.drawable.ic_contacts, size = 20.dp)
                                    }
                                },
                            )
                        } else {
                            Field(
                                label = "Email Address",
                                value = email,
                                onChange = { email = it; err = "" },
                                keyboard = KeyboardType.Email,
                            )
                        }
                    }

                    if (err.isNotEmpty()) {
                        Text(err, color = Pal.Red, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp))
                    }
                    Spacer(Modifier.height(16.dp))
                    GreenButton("Proceed") {
                        if (bank) {
                            if (bankName.isEmpty() || account.isBlank() || holder.isBlank()) {
                                err = "Fill in the bank, account and name"
                                return@GreenButton
                            }
                            nav.push(Route.SendAmount(Target(Kind.BANK, holder.trim(), account.trim(), bankName)))
                        } else if (tab == 0) {
                            val u = vm.db.users.firstOrNull { it.phone == phone.trim() }
                            when {
                                u == null -> err = "No account found for this number"
                                u.phone == me.phone -> err = "You can't send money to yourself"
                                else -> nav.push(Route.SendAmount(Target(Kind.WALLET, u.name, u.phone)))
                            }
                        } else {
                            val q = email.trim()
                            if (q.isEmpty()) {
                                err = "Enter an email address"
                                return@GreenButton
                            }
                            val u = vm.db.users.firstOrNull { it.email.equals(q, ignoreCase = true) }
                            when {
                                u == null -> err = "No account found for this email"
                                u.phone == me.phone -> err = "You can't send money to yourself"
                                else -> nav.push(Route.SendAmount(Target(Kind.WALLET, u.name, u.phone)))
                            }
                        }
                    }
                }

                if (!bank) {
                    Panel {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AppIcon(R.drawable.ic_escrow, size = 20.dp)
                            Spacer(Modifier.width(8.dp))
                            Text("Secure Your Fund Transfer", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                        }
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = "Sending Money to an unknown user? Use eScrow Service to securely transfer funds to another $appName user.",
                            color = Pal.Muted,
                            fontSize = 13.sp,
                            lineHeight = 18.sp,
                        )
                        Spacer(Modifier.height(14.dp))
                        Button(
                            onClick = { showEscrowHistory = true },
                            modifier = Modifier.fillMaxWidth().height(46.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Pal.Card2, contentColor = Pal.Green),
                        ) {
                            Text("ESCROW SERVICE HISTORY", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                }
            }
        }

        if (pickBank) {
            BankPicker(onPick = { bankName = it; pickBank = false }, onClose = { pickBank = false })
        }
    }

    if (showEscrowHistory) {
        val escrowTxns = vm.db.txns.filter {
            it.escrow && (it.fromPhone == me.phone || it.toRef == me.phone)
        }.reversed()
        AlertDialog(
            onDismissRequest = { showEscrowHistory = false },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            title = { Text("Escrow Service History") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (escrowTxns.isEmpty()) {
                        Text("No escrow transfers yet.", color = Pal.Muted, fontSize = 13.sp)
                    } else {
                        escrowTxns.take(5).forEach { t ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        showEscrowHistory = false
                                        nav.push(Route.TxnDetail(t.id))
                                    }
                                    .padding(vertical = 4.dp),
                            ) {
                                Text(t.toName, color = Pal.Ink, modifier = Modifier.weight(1f), fontSize = 13.sp)
                                Text(money(t.amount), color = Pal.Green, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showEscrowHistory = false }) { Text("Close", color = Pal.Green) }
            },
        )
    }
}

/** Custom 3x4 keypad amount entry matching usershow,usingqr.png */
@Composable
fun SendAmountScreen(
    vm: WalletViewModel,
    me: User,
    target: Target,
    nav: Nav,
    initialAmount: Double = 0.0,
) {
    val appName = stringResource(R.string.app_name)
    var amountStr by remember(initialAmount) {
        mutableStateOf(
            if (initialAmount > 0.0) {
                if (initialAmount % 1.0 == 0.0) initialAmount.toLong().toString() else initialAmount.toString()
            } else {
                ""
            },
        )
    }
    var escrow by remember { mutableStateOf(false) }
    var err by remember { mutableStateOf("") }

    fun press(key: String) {
        err = ""
        when (key) {
            "DEL" -> if (amountStr.isNotEmpty()) amountStr = amountStr.dropLast(1)
            "." -> if (!amountStr.contains(".")) amountStr = if (amountStr.isEmpty()) "0." else "$amountStr."
            else -> {
                val parts = amountStr.split(".")
                if (parts.size == 2 && parts[1].length >= 2) return
                if (amountStr == "0") amountStr = key else amountStr += key
            }
        }
    }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar(if (target.kind == Kind.BANK) "Bank Transfer" else "Send Money", { nav.pop() })

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 10.dp),
        ) {
            BalanceCard(vm, me)
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Panel {
                Text(
                    text = if (target.kind == Kind.MERCHANT) target.name else maskName(target.name),
                    color = Color.White,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Spacer(Modifier.height(4.dp))
                val prefix = when (target.kind) {
                    Kind.BANK -> target.bank.ifBlank { "Bank Account" }
                    Kind.MERCHANT -> "Merchant"
                    else -> "$appName ID"
                }
                Text("$prefix - ${target.ref}", color = Pal.Muted, fontSize = 13.sp)

                if (target.kind == Kind.WALLET) {
                    Spacer(Modifier.height(10.dp))
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("Use eScrow Service", color = Pal.Ink, fontSize = 14.sp)
                        Spacer(Modifier.width(6.dp))
                        AppIcon(R.drawable.ic_info, size = 16.dp)
                        Spacer(Modifier.weight(1f))
                        Switch(
                            checked = escrow,
                            onCheckedChange = { escrow = it },
                            colors = SwitchDefaults.colors(checkedTrackColor = Pal.Green, uncheckedTrackColor = Pal.Card2),
                        )
                    }
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 4.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Send Amount", color = Pal.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f))
                Text("रु.  ", color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Medium)
                Column(Modifier.widthIn(min = 120.dp), horizontalAlignment = Alignment.End) {
                    Text(
                        text = amountStr.ifEmpty { "0.00" },
                        color = if (amountStr.isEmpty()) Pal.Muted else Color.White,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                    Spacer(Modifier.height(4.dp))
                    Box(Modifier.width(120.dp).height(1.5.dp).background(Pal.Green))
                }
            }

            if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 13.sp)
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Card)
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            val rows = listOf(
                listOf("1", "2", "3"),
                listOf("4", "5", "6"),
                listOf("7", "8", "9"),
                listOf(".", "0", "DEL"),
            )
            rows.forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    row.forEach { k ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(Pal.Card2)
                                .clickable { press(k) },
                            contentAlignment = Alignment.Center,
                        ) {
                            if (k == "DEL") {
                                AppIcon(R.drawable.ic_backspace, size = 22.dp)
                            } else {
                                Text(k, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Medium)
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(4.dp))
            GreenButton("Continue") {
                val a = amountStr.toDoubleOrNull() ?: 0.0
                when {
                    a <= 0.0 -> err = "Enter an amount"
                    a > me.balance -> err = "Insufficient balance"
                    else -> nav.push(Route.SendDetails(target, a, escrow))
                }
            }
        }
    }
}

/** Purpose & Remarks step matching fullsendmoney.png */
@Composable
fun SendDetailsScreen(vm: WalletViewModel, me: User, route: Route.SendDetails, nav: Nav) {
    val target = route.target
    var amount by remember(route.amount) {
        mutableStateOf(if (route.amount > 0.0) route.amount.toString() else "")
    }
    var editingAmount by remember { mutableStateOf(route.amount <= 0.0) }
    var purpose by remember { mutableStateOf(PURPOSES[0]) }
    var remarks by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar(if (target.kind == Kind.BANK) "Bank Transfer" else "Send Money", { nav.pop() })

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 10.dp),
        ) {
            BalanceCard(vm, me)
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Panel {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = when (target.kind) {
                                Kind.MERCHANT -> "Pay to merchant"
                                Kind.BANK -> "Send fund to bank"
                                else -> "Send fund to"
                            },
                            color = Pal.Muted,
                            fontSize = 12.sp,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = if (target.kind == Kind.MERCHANT) target.name else maskName(target.name),
                            color = Color.White,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = listOf(target.bank, target.ref).filter { it.isNotBlank() }.joinToString(" • "),
                            color = Pal.Ink,
                            fontSize = 12.sp,
                        )
                    }
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { editingAmount = !editingAmount }
                            .padding(horizontal = 6.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val aVal = amount.toDoubleOrNull() ?: 0.0
                        Text("रु. ${num(aVal)}", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(6.dp))
                        AppIcon(R.drawable.ic_edit_pencil, size = 16.dp)
                    }
                }

                if (editingAmount) {
                    Spacer(Modifier.height(10.dp))
                    Field(
                        label = "Amount (NPR)",
                        value = amount,
                        onChange = { amount = it.filter { c -> c.isDigit() || c == '.' }; err = "" },
                        keyboard = KeyboardType.Decimal,
                    )
                }

                HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 14.dp))

                Text("Purpose", color = Color.White, fontWeight = FontWeight.Medium, fontSize = 14.sp)
                Spacer(Modifier.height(10.dp))

                PURPOSES.chunked(2).forEach { pair ->
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        pair.forEach { p ->
                            val selected = p == purpose
                            Row(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .border(
                                        width = if (selected) 1.5.dp else 1.dp,
                                        color = if (selected) Pal.Green else Pal.Line,
                                        shape = RoundedCornerShape(10.dp),
                                    )
                                    .background(Pal.Card2)
                                    .clickable { purpose = p }
                                    .padding(horizontal = 10.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(16.dp)
                                        .clip(CircleShape)
                                        .border(1.5.dp, if (selected) Pal.Green else Pal.Muted, CircleShape),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (selected) Box(Modifier.size(8.dp).clip(CircleShape).background(Pal.Green))
                                }
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = p,
                                    color = if (selected) Color.White else Pal.Ink,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }

                Spacer(Modifier.height(6.dp))
                Text("Remarks", color = Color.White, fontWeight = FontWeight.Medium, fontSize = 14.sp)
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(
                    value = remarks,
                    onValueChange = { remarks = it },
                    placeholder = { Text("Write remarks...", color = Pal.Muted) },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 90.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Pal.Green,
                        unfocusedBorderColor = Pal.Line,
                        focusedContainerColor = Pal.Card2,
                        unfocusedContainerColor = Pal.Card2,
                        focusedTextColor = Pal.Ink,
                        unfocusedTextColor = Pal.Ink,
                        cursorColor = Pal.Green,
                    ),
                )
                if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 13.sp, modifier = Modifier.padding(top = 8.dp))
            }
        }

        Box(Modifier.padding(16.dp)) {
            GreenButton("Continue") {
                val a = amount.toDoubleOrNull() ?: 0.0
                when {
                    a <= 0.0 -> err = "Enter an amount"
                    a > me.balance -> err = "Insufficient balance"
                    else -> nav.push(Route.Confirm(target, a, purpose, remarks.trim(), route.escrow))
                }
            }
        }
    }
}

/**
 * Confirmation screen matching sendmoneycoinform.png.
 * If the user has configured an optional 4-digit MPIN in Menu -> Security -> Change MPIN,
 * tapping Confirm opens the Confirm MPIN bottom sheet matching sendmoney-laststeppasswordmpin.png.
 * Otherwise it executes the transfer immediately (matching passwordless licence-key login).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ConfirmScreen(vm: WalletViewModel, me: User, r: Route.Confirm, nav: Nav) {
    val appName = stringResource(R.string.app_name)
    var err by remember { mutableStateOf("") }
    var showMpinSheet by remember { mutableStateOf(false) }
    var mpinInput by remember { mutableStateOf("") }
    var showMpinDigits by remember { mutableStateOf(false) }
    var mpinErr by remember { mutableStateOf("") }

    fun executeTransfer() {
        vm.act { transfer(me.phone, r.target, r.amount, r.purpose, r.remarks, r.escrow) }
            .onSuccess {
                showMpinSheet = false
                nav.replaceTop(Route.Success(it))
            }
            .onFailure { err = it.message ?: "Failed" }
    }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar(if (r.target.kind == Kind.BANK) "Bank Transfer" else "Send Money", { nav.pop() })

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 10.dp),
        ) {
            BalanceCard(vm, me)
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            NoticeBanner("Please send money only to trusted contacts after proper verification. Be aware of scams and suspicious requests.")

            Panel {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(Pal.Bg)
                        .padding(vertical = 18.dp, horizontal = 12.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text("You are paying", color = Pal.Ink, fontSize = 12.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(money(r.amount), color = Pal.Green, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (r.target.kind == Kind.BANK) "Bank Transfer" else "Send Money",
                        color = Color.White,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }

                Spacer(Modifier.height(14.dp))
                Text("Payment Details", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                Spacer(Modifier.height(6.dp))
                Kv(if (r.target.kind == Kind.WALLET) "$appName ID" else "Account / Code", r.target.ref)
                Kv("Receiver Name", if (r.target.kind == Kind.MERCHANT) r.target.name else maskName(r.target.name))
                if (r.target.bank.isNotBlank()) Kv("Bank", r.target.bank)
                Kv("Purpose", r.purpose)
                Kv("Remarks", r.remarks)
                if (r.escrow) Kv("eScrow Service", "Enabled")
            }

            Panel {
                Text("Your Bill", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                Spacer(Modifier.height(8.dp))
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Total Paying Amount", color = Pal.Muted, fontSize = 13.sp, modifier = Modifier.weight(1f))
                    Text(num(r.amount), color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                }
            }

            if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 13.sp)
        }

        Box(Modifier.padding(16.dp)) {
            GreenButton("Confirm") {
                if (me.mpin.isNotEmpty()) {
                    mpinInput = ""
                    mpinErr = ""
                    showMpinSheet = true
                } else {
                    executeTransfer()
                }
            }
        }
    }

    if (showMpinSheet) {
        ModalBottomSheet(
            onDismissRequest = { showMpinSheet = false },
            containerColor = Pal.Card,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("Confirm MPIN", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Text("MPIN", color = Pal.Ink, fontSize = 13.sp)
                OutlinedTextField(
                    value = mpinInput,
                    onValueChange = { if (it.length <= 4) { mpinInput = it.filter(Char::isDigit); mpinErr = "" } },
                    placeholder = { Text("Enter 4-digit MPIN", color = Pal.Muted) },
                    singleLine = true,
                    visualTransformation = if (showMpinDigits) VisualTransformation.None else PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    trailingIcon = {
                        IconButton(onClick = { showMpinDigits = !showMpinDigits }) {
                            AppIcon(if (showMpinDigits) R.drawable.ic_eye_open else R.drawable.ic_eye_hidden, size = 20.dp)
                        }
                    },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Pal.Green,
                        unfocusedBorderColor = Pal.Line,
                        focusedContainerColor = Pal.Card2,
                        unfocusedContainerColor = Pal.Card2,
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                    ),
                )
                if (mpinErr.isNotEmpty()) Text(mpinErr, color = Pal.Red, fontSize = 12.sp)

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .clickable(enabled = me.biometricEnabled) { executeTransfer() }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    AppIcon(R.drawable.ic_biometric, size = 24.dp)
                    Spacer(Modifier.width(10.dp))
                    Text(
                        text = if (me.biometricEnabled) {
                            "Biometric enabled — tap here to confirm or enter MPIN."
                        } else {
                            "You can also use Biometric for future transactions. To use, enable it from the settings menu in the app"
                        },
                        color = Pal.Ink,
                        fontSize = 12.sp,
                        lineHeight = 16.sp,
                    )
                }

                GreenButton("Confirm") {
                    if (mpinInput == me.mpin) {
                        executeTransfer()
                    } else {
                        mpinErr = "Incorrect MPIN"
                    }
                }
            }
        }
    }
}

/** Success screen matching successfulsendmoney.png with PDF export and Split Payment dialog */
@Composable
fun SuccessScreen(t: Txn, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    val load = t.kind == Kind.LOAD
    var showSplit by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("", { nav.toHome() }) {
            IconButton(onClick = {
                val ok = exportTxnPdf(ctx, t, appName)
                Toast.makeText(
                    ctx,
                    if (ok) "PDF receipt saved to Downloads/Wallet" else "Could not export PDF",
                    Toast.LENGTH_SHORT,
                ).show()
            }) {
                AppIcon(R.drawable.ic_export_pdf, size = 22.dp)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Panel {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = if (load) "Money Loaded!" else "Payment Successful!",
                        color = Color.White,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.height(16.dp))
                    AppIcon(R.drawable.ic_check_circle, size = 66.dp)
                    Spacer(Modifier.height(16.dp))
                    Text("NPR ${num(t.amount)}", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (load) "Loaded via ${t.via}" else "Fund Transferred to ${t.toName}",
                        color = Pal.Ink,
                        fontSize = 14.sp,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = SimpleDateFormat("dd MMM, yyyy hh:mm a", Locale.US).format(Date(t.ts)).uppercase(),
                        color = Pal.Muted,
                        fontSize = 11.sp,
                    )
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { nav.push(Route.TxnDetail(t.id)) }
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("View Details", color = Pal.Green, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                        Spacer(Modifier.width(6.dp))
                        AppIcon(R.drawable.ic_chevron_right, size = 14.dp)
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(Pal.Bg)
                            .clickable { copyToClipboard(ctx, "Transaction Code", t.id) }
                            .padding(horizontal = 14.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Transaction Code", color = Pal.Muted, fontSize = 13.sp, modifier = Modifier.weight(1f))
                        Text(t.id, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .border(0.8.dp, Pal.Line, RoundedCornerShape(10.dp))
                            .clickable { showSplit = true }
                            .padding(horizontal = 14.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        AppIcon(R.drawable.ic_split_payment, size = 20.dp)
                        Spacer(Modifier.width(10.dp))
                        Text("Split payment with friends?", color = Pal.Ink, fontSize = 13.sp, modifier = Modifier.weight(1f))
                        AppIcon(R.drawable.ic_chevron_right, size = 16.dp)
                    }
                }
            }

            GreenButton("Done") { nav.toHome() }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0xFF0E6AA7))
                    .padding(18.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("BOOK", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Text("INTERNATIONAL FLIGHTS", color = Color(0xFFFFD84D), fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
                }
            }
        }
    }

    if (showSplit) {
        SplitPaymentDialog(amount = t.amount, ref = t.id, onClose = { showSplit = false })
    }
}

@Composable
fun SplitPaymentDialog(amount: Double, ref: String, onClose: () -> Unit) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    var people by remember { mutableIntStateOf(2) }
    val perPerson = amount / people

    AlertDialog(
        onDismissRequest = onClose,
        containerColor = Pal.Card,
        titleContentColor = Color.White,
        title = { Text("Split Payment") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Total: ${money(amount)}", color = Pal.Ink, fontSize = 14.sp)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Split between:", color = Pal.Muted, modifier = Modifier.weight(1f))
                    TextButton(onClick = { if (people > 2) people-- }) { Text("-", color = Pal.Green, fontSize = 18.sp) }
                    Text("$people", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    TextButton(onClick = { if (people < 20) people++ }) { Text("+", color = Pal.Green, fontSize = 18.sp) }
                }
                Text("Each pays: ${money(perPerson)}", color = Pal.Green, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val msg = "Split ${money(amount)} ($ref) across $people people: ${money(perPerson)} each on $appName."
                val i = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, msg)
                }
                ctx.startActivity(Intent.createChooser(i, null))
                onClose()
            }) { Text("Share Split", color = Pal.Green, fontWeight = FontWeight.Bold) }
        },
        dismissButton = {
            TextButton(onClick = onClose) { Text("Cancel", color = Pal.Muted) }
        },
    )
}
