package com.placeholder.wallet

import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Statement & Transaction Detail screens:
 * - StatementScreen: Search, Debit/Credit filter, CSV export, Share summary, date-grouped ledger
 * - TxnDetailScreen: Matches paymentstatement-1 + sendmoneystatement + moneyreceivestatement
 *   with Withdrawable/Pending/Lien card, Split payment, Raise Issue ticket, and PDF receipt export.
 */

private fun isDebit(t: Txn, me: User) = t.kind != Kind.LOAD && t.fromPhone == me.phone

private fun title(t: Txn, me: User) = when {
    t.kind == Kind.LOAD -> "Loaded via ${t.via}"
    t.kind == Kind.MERCHANT -> "Paid for ${t.toName}"
    isDebit(t, me) -> "Fund Transferred to ${t.toName}"
    else -> "Fund Transferred by ${t.fromName}"
}

@Composable
fun StatementScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    var q by remember { mutableStateOf("") }
    var filterMode by remember { mutableIntStateOf(0) } // 0 = All, 1 = Debit, 2 = Credit
    val dayFmt = remember { SimpleDateFormat("EEE, MMM d", Locale.US) }
    val timeFmt = remember { SimpleDateFormat("hh:mm a", Locale.US) }

    val list = vm.db.txns
        .filter { it.fromPhone == me.phone || (it.kind == Kind.WALLET && it.toRef == me.phone) }
        .reversed()
        .filter { t ->
            val matchesFilter = when (filterMode) {
                1 -> isDebit(t, me)
                2 -> !isDebit(t, me)
                else -> true
            }
            val matchesQuery = q.isBlank() ||
                title(t, me).contains(q, ignoreCase = true) ||
                t.id.contains(q, ignoreCase = true) ||
                t.purpose.contains(q, ignoreCase = true) ||
                t.toRef.contains(q, ignoreCase = true)
            matchesFilter && matchesQuery
        }

    Column(Modifier.fillMaxSize().background(Pal.Bg)) {
        TopBar("Statement", null) {
            IconButton(onClick = {
                val summary = if (list.isEmpty()) {
                    "No $appName transactions yet."
                } else {
                    list.take(10).joinToString("\n") { t ->
                        val sign = if (isDebit(t, me)) "-" else "+"
                        "${t.id}: ${title(t, me)} ($sign${num(t.amount)})"
                    }
                }
                val i = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, "$appName Statement for ${me.name}:\n$summary")
                }
                ctx.startActivity(Intent.createChooser(i, null))
            }) {
                AppIcon(R.drawable.ic_share, size = 22.dp)
            }
            IconButton(onClick = {
                val ok = exportStatementCsv(ctx, list, me)
                Toast.makeText(
                    ctx,
                    if (ok) "Statement CSV saved to Downloads/Wallet" else "Could not export statement",
                    Toast.LENGTH_SHORT,
                ).show()
            }) {
                AppIcon(R.drawable.ic_export_excel, size = 22.dp)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            BalanceCard(vm, me)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) {
                    Field(
                        label = "Search Statement",
                        value = q,
                        onChange = { q = it },
                        trailingIcon = { AppIcon(R.drawable.ic_search, size = 20.dp) },
                    )
                }
                Spacer(Modifier.width(10.dp))
                Column(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (filterMode == 0) Pal.Card2 else Pal.BadgeGreenBg)
                        .clickable { filterMode = (filterMode + 1) % 3 }
                        .padding(horizontal = 12.dp, vertical = 14.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    AppIcon(R.drawable.ic_filter, size = 22.dp)
                }
            }
            if (filterMode != 0) {
                Text(
                    text = "Filter: ${if (filterMode == 1) "Debit (Out)" else "Credit (In)"}  (tap filter to change)",
                    color = Pal.Green,
                    fontSize = 11.sp,
                )
            }
        }

        // Small green downward divider indicator matching statementpage-sane.png
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 2.dp),
            contentAlignment = Alignment.Center,
        ) {
            HorizontalDivider(color = Pal.Line)
            Box(
                modifier = Modifier
                    .size(20.dp)
                    .clip(CircleShape)
                    .background(Pal.Green),
                contentAlignment = Alignment.Center,
            ) {
                AppIcon(R.drawable.ic_chevron_down, size = 12.dp)
            }
        }

        if (list.isEmpty()) {
            Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.TopCenter) {
                Text("No transactions yet.", color = Pal.Muted, fontSize = 14.sp)
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                var lastDay = ""
                items(list) { t ->
                    val day = dayFmt.format(Date(t.ts))
                    if (day != lastDay) {
                        lastDay = day
                        Text(
                            text = day.uppercase(),
                            color = Pal.Ink,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.padding(top = 6.dp, bottom = 2.dp),
                        )
                    }
                    val debit = isDebit(t, me)
                    val after = if (t.fromPhone == me.phone) t.fromAfter else t.toAfter
                    Panel(onClick = { nav.push(Route.TxnDetail(t.id)) }) {
                        Row(verticalAlignment = Alignment.Top) {
                            AppIcon(
                                if (t.kind == Kind.MERCHANT) R.drawable.ic_txn_paid else R.drawable.ic_txn_transfer,
                                size = 34.dp,
                            )
                            Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                                Text(
                                    text = title(t, me),
                                    color = Color.White,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Medium,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(timeFmt.format(Date(t.ts)), color = Pal.Muted, fontSize = 11.sp)
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                AppIcon(
                                    if (debit) R.drawable.ic_debit_arrow else R.drawable.ic_credit_arrow,
                                    size = 12.dp,
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = num(t.amount),
                                    color = if (debit) Pal.Red else Pal.Green,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    style = TextStyle(fontFeatureSettings = "tnum"),
                                )
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(Modifier.padding(start = 46.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text("BALANCE  ", color = Pal.Muted, fontSize = 11.sp)
                            Text(
                                text = if (vm.db.hideBalance) "XXXX.XX" else num(after),
                                color = Color.White,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.SemiBold,
                                style = TextStyle(fontFeatureSettings = "tnum"),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun TxnDetailScreen(vm: WalletViewModel, id: String, nav: Nav) {
    val ctx = LocalContext.current
    val appName = stringResource(R.string.app_name)
    val t = vm.db.txns.firstOrNull { it.id == id }
    val me = vm.me
    val hide = vm.db.hideBalance
    val dateFmt = remember { SimpleDateFormat("yyyy-MM-dd hh:mm a", Locale.US) }

    var showSplit by remember { mutableStateOf(false) }
    var showIssue by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("Statement", { nav.pop() }) {
            if (t != null) {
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
        }
        if (t == null || me == null) {
            Text("Transaction not found.", color = Pal.Muted, modifier = Modifier.padding(16.dp))
            return@Column
        }

        // Expanded balance header matching paymentstatement-1.png
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Pal.Header)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(Modifier.fillMaxWidth()) {
                Text("WITHDRAWABLE AMOUNT", color = Pal.Muted, fontSize = 11.sp, letterSpacing = 0.8.sp)
                Spacer(Modifier.height(4.dp))
                Row(
                    modifier = Modifier.clickable { vm.act { setHideBalance(!hide) } },
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (hide) "NPR XXXX.XX" else money(me.balance),
                        color = Color.White,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold,
                        style = TextStyle(fontFeatureSettings = "tnum"),
                    )
                    Spacer(Modifier.width(10.dp))
                    AppIcon(if (hide) R.drawable.ic_eye_hidden else R.drawable.ic_eye_open, size = 20.dp)
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Pal.Card)
                    .padding(vertical = 12.dp, horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Pending Amount", color = Pal.Muted, fontSize = 11.sp)
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = if (hide) "NPR XXXX.XX" else "NPR 0.00",
                        color = Color.White,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Box(Modifier.width(1.dp).height(26.dp).background(Pal.Line))
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Lien Amount", color = Pal.Muted, fontSize = 11.sp)
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = if (hide) "NPR XXXX.XX" else "NPR 0.00",
                        color = Color.White,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        val debit = isDebit(t, me)
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Panel(onClick = { showSplit = true }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    AppIcon(R.drawable.ic_split_payment, size = 20.dp)
                    Spacer(Modifier.width(10.dp))
                    Text("Split payment with friends?", color = Pal.Ink, fontSize = 13.sp, modifier = Modifier.weight(1f))
                    AppIcon(R.drawable.ic_chevron_right, size = 16.dp)
                }
            }

            Panel {
                Row(verticalAlignment = Alignment.Top) {
                    AppIcon(
                        if (t.kind == Kind.MERCHANT) R.drawable.ic_txn_paid else R.drawable.ic_txn_transfer,
                        size = 34.dp,
                    )
                    Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                        Text(
                            text = when {
                                t.kind == Kind.LOAD -> "Load Money"
                                t.kind == Kind.MERCHANT -> "Merchant $appName Transfer"
                                debit -> "Fund Transfer to ${t.toName}"
                                else -> "Fund Received from ${t.fromName}"
                            },
                            color = Color.White,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(dateFmt.format(Date(t.ts)), color = Pal.Muted, fontSize = 11.sp)
                        Spacer(Modifier.height(6.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(Pal.BadgeGreenBg)
                                .padding(horizontal = 10.dp, vertical = 3.dp),
                        ) {
                            Text("COMPLETE", color = Pal.BadgeGreenInk, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        AppIcon(if (debit) R.drawable.ic_debit_arrow else R.drawable.ic_credit_arrow, size = 12.dp)
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = num(t.amount),
                            color = if (debit) Pal.Red else Pal.Green,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            style = TextStyle(fontFeatureSettings = "tnum"),
                        )
                    }
                }

                HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 12.dp))

                DetailPair(
                    leftLabel = "Amount (NPR):",
                    leftVal = num(t.amount),
                    rightLabel = "Transaction Code:",
                    rightVal = t.id,
                    onRightClick = { copyToClipboard(ctx, "Transaction Code", t.id) },
                )
                Spacer(Modifier.height(10.dp))
                DetailPair(
                    leftLabel = "Processed By:",
                    leftVal = t.fromPhone,
                    rightLabel = "Channel:",
                    rightVal = "App",
                )
                HorizontalDivider(color = Pal.Line, modifier = Modifier.padding(vertical = 12.dp))

                if (t.kind == Kind.LOAD) {
                    DetailPair(
                        leftLabel = "Via:",
                        leftVal = t.via,
                        rightLabel = "Purpose:",
                        rightVal = t.purpose.ifBlank { "-" },
                    )
                } else {
                    DetailPair(
                        leftLabel = "Purpose:",
                        leftVal = t.purpose.ifBlank { "-" },
                        rightLabel = "Receiver Name:",
                        rightVal = t.toName,
                    )
                    Spacer(Modifier.height(10.dp))
                    DetailPair(
                        leftLabel = "Payment Method:",
                        leftVal = if (t.kind == Kind.BANK) t.bank.ifBlank { "Bank Transfer" } else "$appName Wallet",
                        rightLabel = if (t.kind == Kind.WALLET) "Receiver $appName Id:" else "Account / Code:",
                        rightVal = t.toRef,
                    )
                    Spacer(Modifier.height(10.dp))
                    DetailPair(
                        leftLabel = "Remarks:",
                        leftVal = t.remarks.ifBlank { "-" },
                        rightLabel = "Initiator Name:",
                        rightVal = t.fromName,
                    )
                }
            }

            GreenButton("Done") { nav.pop() }
            Button(
                onClick = { showIssue = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .border(1.dp, Pal.Line, RoundedCornerShape(10.dp)),
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Pal.Bg, contentColor = Color.White),
            ) {
                Text("RAISE ISSUE", fontWeight = FontWeight.Bold, fontSize = 14.sp)
            }
            GhostButton("Finish") { nav.toHome() }
            Spacer(Modifier.height(12.dp))
        }
    }

    if (showSplit && t != null) {
        SplitPaymentDialog(amount = t.amount, ref = t.id, onClose = { showSplit = false })
    }

    if (showIssue && t != null && me != null) {
        RaiseIssueDialog(
            txnId = t.id,
            onSubmit = { category, msg ->
                val ticket = vm.act { raiseIssue(me.phone, t.id, category, msg) }
                Toast.makeText(ctx, "Ticket ${ticket.id} created", Toast.LENGTH_SHORT).show()
                showIssue = false
            },
            onClose = { showIssue = false },
        )
    }
}

@Composable
fun RaiseIssueDialog(
    txnId: String,
    onSubmit: (category: String, message: String) -> Unit,
    onClose: () -> Unit,
) {
    val categories = listOf("Transaction Pending", "Wrong Recipient", "Amount Discrepancy", "Other")
    var category by remember { mutableStateOf(categories[0]) }
    var message by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onClose,
        containerColor = Pal.Card,
        titleContentColor = Color.White,
        title = { Text("Raise Issue ($txnId)") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                categories.forEach { c ->
                    Text(
                        text = (if (c == category) "● " else "○ ") + c,
                        color = if (c == category) Pal.Green else Pal.Ink,
                        fontSize = 13.sp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { category = c }
                            .padding(vertical = 4.dp),
                    )
                }
                Field("Describe your issue", message, { message = it }, singleLine = false)
            }
        },
        confirmButton = {
            TextButton(onClick = { onSubmit(category, message) }) {
                Text("Submit", color = Pal.Green, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onClose) { Text("Cancel", color = Pal.Muted) }
        },
    )
}

@Composable
private fun DetailPair(
    leftLabel: String,
    leftVal: String,
    rightLabel: String,
    rightVal: String,
    onRightClick: (() -> Unit)? = null,
) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Column(Modifier.weight(1f)) {
            Text(leftLabel, color = Pal.Muted, fontSize = 12.sp)
            Spacer(Modifier.height(2.dp))
            Text(leftVal, color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium)
        }
        Column(
            Modifier
                .weight(1f)
                .then(if (onRightClick != null) Modifier.clickable(onClick = onRightClick) else Modifier),
        ) {
            Text(rightLabel, color = Pal.Muted, fontSize = 12.sp)
            Spacer(Modifier.height(2.dp))
            Text(rightVal, color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium)
        }
    }
}
