package com.placeholder.wallet

import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Load Money flow:
 * - LoadMoneyScreen: Link bank account + Internet Banking / Load Via Card / Cash Points
 * - LoadViaScreen: Search bar + "WE ACCEPT" card strip + Domestic/International Card
 * - LoadCardScreen: Licensed card load (me.canLoad check), BankPicker, +500..+5000 chips, Purpose
 * - BankPicker: Searchable full Nepal bank list
 */

@Composable
fun LoadMoneyScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val ctx = LocalContext.current
    var showLinkBank by remember { mutableStateOf(false) }
    var infoDialog by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("Load Money", { nav.pop() })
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
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Panel(onClick = { showLinkBank = true }) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    AppIcon(R.drawable.ic_plus, size = 28.dp)
                    Spacer(Modifier.height(10.dp))
                    Text("Link another account", color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Medium)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (me.linkedBanks.isEmpty()) {
                            "Get connected to bank account for easiest way to load your fund instantly."
                        } else {
                            "Linked (${me.linkedBanks.size}): ${me.linkedBanks.joinToString(", ")}"
                        },
                        color = Pal.Muted,
                        fontSize = 12.sp,
                        textAlign = TextAlign.Center,
                    )
                }
            }

            Text("Load Options", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)

            Panel {
                LoadOption(
                    icon = R.drawable.ic_internet_banking,
                    title = "Internet Banking",
                    sub = "You can load fund instantly from your e-banking.",
                ) {
                    infoDialog = "Internet Banking" to if (me.linkedBanks.isEmpty()) {
                        "Link a bank account above or use Load Via Card for instant wallet top-up."
                    } else {
                        "Linked accounts ready for e-banking:\n• " + me.linkedBanks.joinToString("\n• ")
                    }
                }
                HorizontalDivider(color = Pal.Line)
                LoadOption(
                    icon = R.drawable.ic_load_via_card,
                    title = "Load Via Card",
                    sub = "You can load fund instantly from Visa/MasterCard.",
                ) { nav.push(Route.LoadVia) }
                HorizontalDivider(color = Pal.Line)
                LoadOption(
                    icon = R.drawable.ic_cash_points,
                    title = "Cash Points",
                    sub = "We have cash points across the country. You can load fund from cash points.",
                ) {
                    infoDialog = "Cash Points" to "Authorized Cash Points are available in Kathmandu, Pokhara, Lalitpur, Biratnagar, Chitwan, and Butwal."
                }
            }
        }
    }

    if (showLinkBank) {
        var selectedBank by remember { mutableStateOf(BANKS.first()) }
        var acct by remember { mutableStateOf("") }
        var pickBank by remember { mutableStateOf(false) }
        var err by remember { mutableStateOf("") }

        if (pickBank) {
            BankPicker(onPick = { selectedBank = it; pickBank = false }, onClose = { pickBank = false })
        } else {
            AlertDialog(
                onDismissRequest = { showLinkBank = false },
                containerColor = Pal.Card,
                titleContentColor = Color.White,
                title = { Text("Link Bank Account") },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        PickerField("Bank", selectedBank) { pickBank = true }
                        Field("Account Number", acct, { acct = it; err = "" }, keyboard = KeyboardType.Number)
                        if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 12.sp)
                    }
                },
                confirmButton = {
                    TextButton(onClick = {
                        vm.act { linkBankAccount(me.phone, "$selectedBank • ${acct.trim()}") }
                            .onSuccess {
                                Toast.makeText(ctx, "Bank account linked", Toast.LENGTH_SHORT).show()
                                showLinkBank = false
                            }
                            .onFailure { err = it.message ?: "Failed" }
                    }) { Text("Link", color = Pal.Green, fontWeight = FontWeight.Bold) }
                },
                dismissButton = {
                    TextButton(onClick = { showLinkBank = false }) { Text("Cancel", color = Pal.Muted) }
                },
            )
        }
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
private fun LoadOption(icon: Int, title: String, sub: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AppIcon(icon, size = 30.dp)
        Column(Modifier.padding(start = 14.dp)) {
            Text(title, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(2.dp))
            Text(sub, color = Pal.Muted, fontSize = 12.sp, lineHeight = 16.sp)
        }
    }
}

@Composable
fun LoadViaScreen(nav: Nav) {
    var q by remember { mutableStateOf("") }
    val options = remember {
        listOf(
            Triple(R.drawable.ic_card_domestic, "Domestic Card", false),
            Triple(R.drawable.ic_card_international, "International Card", true),
        )
    }
    val filtered = options.filter { q.isBlank() || it.second.contains(q, ignoreCase = true) }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar("Load Via Card", { nav.pop() })

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f)) {
                Field(
                    label = "Search anything",
                    value = q,
                    onChange = { q = it },
                    trailingIcon = { AppIcon(R.drawable.ic_search, size = 20.dp) },
                )
            }
            Spacer(Modifier.width(12.dp))
            AppIcon(R.drawable.ic_nav_more, size = 26.dp)
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Color.White),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .background(Color(0xFF0E9F1C))
                    .padding(horizontal = 14.dp, vertical = 12.dp),
            ) {
                Text("WE ACCEPT", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
            Row(
                modifier = Modifier.weight(1f).padding(horizontal = 12.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AppIcon(R.drawable.ic_visa, size = 30.dp)
                AppIcon(R.drawable.ic_mastercard, size = 30.dp)
                AppIcon(R.drawable.ic_unionpay, size = 30.dp)
            }
        }

        Column(Modifier.fillMaxWidth().background(Pal.Card)) {
            filtered.forEachIndexed { idx, (icon, label, intl) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { nav.push(Route.LoadCard(intl)) }
                        .padding(horizontal = 16.dp, vertical = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    AppIcon(icon, size = 30.dp)
                    Text(label, color = Color.White, fontSize = 15.sp, modifier = Modifier.padding(start = 14.dp))
                }
                if (idx < filtered.lastIndex) HorizontalDivider(color = Pal.Line)
            }
        }
    }
}

/** No verification: any amount is added instantly, only if the user is licensed (me.canLoad). */
@Composable
fun LoadCardScreen(vm: WalletViewModel, me: User, intl: Boolean, nav: Nav) {
    var bank by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var purpose by remember { mutableStateOf("") }
    var pickBank by remember { mutableStateOf(false) }
    var pickPurpose by remember { mutableStateOf(false) }
    var err by remember { mutableStateOf("") }

    Box(Modifier.fillMaxSize().background(Pal.Bg)) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
            TopBar(if (intl) "International Card" else "Domestic Card", { nav.pop() }) {
                AppIcon(R.drawable.ic_info, Modifier.padding(12.dp), size = 22.dp)
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Pal.Header)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
            ) {
                BalanceCard(vm, me)
            }

            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (!me.canLoad) {
                    Panel {
                        Text(
                            text = "Your account is not licensed to load money. Ask the admin.",
                            color = Pal.Red,
                            fontSize = 14.sp,
                        )
                    }
                } else {
                    Panel {
                        if (!intl) {
                            PickerField("Bank", bank.ifEmpty { "Select" }) { pickBank = true }
                            Spacer(Modifier.height(14.dp))
                        }

                        Field(
                            label = "Amount (NPR)",
                            value = amount,
                            onChange = { amount = it.filter { c -> c.isDigit() || c == '.' }; err = "" },
                            keyboard = KeyboardType.Decimal,
                            trailingIcon = {
                                if (amount.isNotEmpty()) {
                                    IconButton(onClick = { amount = "" }) {
                                        AppIcon(R.drawable.ic_clear_circle, size = 18.dp)
                                    }
                                }
                            },
                        )

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState())
                                .padding(vertical = 12.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            listOf(500, 1000, 2000, 5000).forEach { add ->
                                Text(
                                    text = "+ $add",
                                    color = Pal.Green,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .border(1.dp, Pal.Green, RoundedCornerShape(8.dp))
                                        .clickable {
                                            val next = (amount.toDoubleOrNull() ?: 0.0) + add
                                            amount = if (next % 1.0 == 0.0) next.toLong().toString() else next.toString()
                                            err = ""
                                        }
                                        .padding(horizontal = 12.dp, vertical = 7.dp),
                                )
                            }
                        }

                        PickerField("Purpose", purpose.ifEmpty { "Select" }) { pickPurpose = true }
                        if (err.isNotEmpty()) {
                            Text(err, color = Pal.Red, fontSize = 13.sp, modifier = Modifier.padding(top = 10.dp))
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        GhostButton("Clear", Modifier.weight(1f)) {
                            amount = ""
                            bank = ""
                            purpose = ""
                            err = ""
                        }
                        GreenButton("Check", Modifier.weight(1f)) {
                            val a = amount.toDoubleOrNull() ?: 0.0
                            if (!intl && bank.isEmpty()) {
                                err = "Select a bank"
                                return@GreenButton
                            }
                            val via = if (intl) "International card" else "Domestic card ($bank)"
                            vm.act { loadMoney(me.phone, a, via, purpose) }
                                .onSuccess { nav.replaceTop(Route.Success(it)) }
                                .onFailure { err = it.message ?: "Failed" }
                        }
                    }
                }
            }
        }

        if (pickBank) BankPicker(onPick = { bank = it; pickBank = false }, onClose = { pickBank = false })

        if (pickPurpose) {
            AlertDialog(
                onDismissRequest = { pickPurpose = false },
                containerColor = Pal.Card,
                titleContentColor = Color.White,
                title = { Text("Select Purpose") },
                text = {
                    Column {
                        PURPOSES.forEach { p ->
                            Text(
                                text = p,
                                color = if (p == purpose) Pal.Green else Pal.Ink,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        purpose = p
                                        pickPurpose = false
                                    }
                                    .padding(vertical = 10.dp),
                            )
                        }
                    }
                },
                confirmButton = {
                    TextButton(onClick = { pickPurpose = false }) { Text("Close", color = Pal.Muted) }
                },
            )
        }
    }
}

@Composable
fun BankPicker(onPick: (String) -> Unit, onClose: () -> Unit) {
    var q by remember { mutableStateOf("") }
    BackHandler(onBack = onClose)
    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 8.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onClose) { AppIcon(R.drawable.ic_back, size = 22.dp) }
            Box(Modifier.weight(1f).padding(end = 8.dp)) {
                Field(
                    label = "Search Bank",
                    value = q,
                    onChange = { q = it },
                    trailingIcon = { AppIcon(R.drawable.ic_search, size = 20.dp) },
                )
            }
        }
        LazyColumn(Modifier.fillMaxSize().background(Pal.Card)) {
            items(BANKS.filter { it.contains(q, ignoreCase = true) }) { b ->
                Text(
                    text = b.uppercase(),
                    color = Color.White,
                    fontSize = 13.sp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onPick(b) }
                        .padding(horizontal = 16.dp, vertical = 16.dp),
                )
                HorizontalDivider(color = Pal.Line)
            }
        }
    }
}
