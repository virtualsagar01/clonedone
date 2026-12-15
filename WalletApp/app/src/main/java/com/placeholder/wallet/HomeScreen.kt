package com.placeholder.wallet

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Main Home dashboard matching `homepage-1balance`, `homepage2-scroll`, and `homepage-3-scroll`.
 * - Top header + overlapping Balance & Quick Actions card.
 * - Quick Actions (`Load Money`, `Send Money`, `Bank Transfer`, `Remittance`) are interactive;
 *   top-bar utility icons and lower service grid tiles stay display-only per design spec.
 * - Floating `Scan & Pay` button appears once the user scrolls past the top cards.
 */
@Composable
fun HomeScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val appName = stringResource(R.string.app_name)
    var editPoints by remember { mutableStateOf(false) }
    var showRemittanceInfo by remember { mutableStateOf(false) }
    val hide = vm.db.hideBalance
    val listState = rememberLazyListState()
    val showFloatingScan by remember {
        derivedStateOf { listState.firstVisibleItemIndex >= 2 }
    }

    Box(Modifier.fillMaxSize().background(Pal.Bg)) {
        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                // Dark header + overlapping Balance & Quick Actions card matching homepage-1balance
                Box(Modifier.fillMaxWidth()) {
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .height(128.dp)
                            .clip(RoundedCornerShape(bottomStart = 20.dp, bottomEnd = 20.dp))
                            .background(Pal.Header),
                    )
                    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 12.dp, bottom = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(Modifier.clickable { nav.push(Route.Profile) }) {
                                Avatar(me, 40.dp)
                                AppIcon(
                                    R.drawable.ic_verified,
                                    size = 14.dp,
                                    modifier = Modifier.align(Alignment.BottomEnd),
                                )
                            }
                            Text(
                                text = "Hi, ${me.name}",
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier
                                    .weight(1f)
                                    .padding(horizontal = 12.dp),
                            )
                            // Top placeholders: no action per owner decision
                            AppIcon(R.drawable.ic_search, Modifier.padding(6.dp), size = 22.dp)
                            AppIcon(R.drawable.ic_bell, Modifier.padding(6.dp), size = 22.dp)
                            AppIcon(R.drawable.ic_chatbot, Modifier.padding(start = 6.dp), size = 24.dp)
                        }

                        Panel(contentPadding = 14.dp) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(
                                    modifier = Modifier.weight(1f),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    AppIcon(R.drawable.ic_wallet, size = 24.dp)
                                    Column(Modifier.padding(start = 8.dp)) {
                                        Text(
                                            text = if (hide) "NPR XXXX.XX" else money(me.balance),
                                            color = Color.White,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.Bold,
                                            style = TextStyle(fontFeatureSettings = "tnum"),
                                            softWrap = false,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                        Text("Balance", color = Pal.Muted, fontSize = 11.sp)
                                    }
                                }

                                Box(
                                    modifier = Modifier
                                        .padding(horizontal = 4.dp)
                                        .size(34.dp)
                                        .clip(CircleShape)
                                        .background(Pal.Card2)
                                        .clickable { vm.act { setHideBalance(!hide) } },
                                    contentAlignment = Alignment.Center,
                                ) {
                                    AppIcon(
                                        if (hide) R.drawable.ic_eye_hidden else R.drawable.ic_eye_open,
                                        size = 20.dp,
                                    )
                                }

                                Row(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(8.dp))
                                        .clickable { editPoints = true }
                                        .padding(vertical = 4.dp, horizontal = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.End,
                                ) {
                                    AppIcon(R.drawable.ic_reward, size = 22.dp)
                                    Column(Modifier.padding(start = 6.dp)) {
                                        Text(
                                            text = if (hide) "XXXX.XX" else num(me.points),
                                            color = Color.White,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.Bold,
                                            style = TextStyle(fontFeatureSettings = "tnum"),
                                            softWrap = false,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                        Text(
                                            text = if (hide) "Reward Points" else "Fonepoints",
                                            color = Pal.Muted,
                                            fontSize = 11.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                    Spacer(Modifier.width(4.dp))
                                    AppIcon(R.drawable.ic_chevron_right, size = 14.dp)
                                }
                            }

                            HorizontalDivider(
                                color = Pal.Line,
                                modifier = Modifier.padding(vertical = 12.dp),
                            )

                            // Four primary quick actions in the balance panel
                            Row(Modifier.fillMaxWidth()) {
                                QuickAction(R.drawable.ic_load_money, "Load Money") { nav.push(Route.LoadMoney) }
                                QuickAction(R.drawable.ic_send_money, "Send Money") { nav.push(Route.Send(false)) }
                                QuickAction(R.drawable.ic_bank_transfer, "Bank Transfer") { nav.push(Route.Send(true)) }
                                QuickAction(R.drawable.ic_remittance, "Remittance") { showRemittanceInfo = true }
                            }
                        }
                    }
                }
            }

            // Display-only sections matching homepage-1balance, homepage2-scroll, and homepage-3-scroll
            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    ServiceSection(
                        title = "Utility & Bill Payments",
                        items = listOf(
                            R.drawable.ic_topup_data to "Topup & Data",
                            R.drawable.ic_electricity to "Electricity",
                            R.drawable.ic_khanepani to "Khanepani",
                            R.drawable.ic_internet to "Internet",
                            R.drawable.ic_govt_payment to "Govt. Payment",
                            R.drawable.ic_data_voice_pack to "Data/Voice Pack",
                            R.drawable.ic_education_fee to "Education Fee",
                            R.drawable.ic_more_circle to "",
                        ),
                    )
                }
            }

            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    ServiceSection(
                        title = "Travels & Ticketing",
                        items = listOf(
                            R.drawable.ic_airlines to "Airlines",
                            R.drawable.ic_intl_airlines to "Intl Airlines",
                            R.drawable.ic_hotels to "Hotels",
                            R.drawable.ic_bus_ticket to "Bus Ticket",
                            R.drawable.ic_movies to "Movies",
                            R.drawable.ic_ntag_topup to "N-Tag Topup",
                            R.drawable.ic_events to "Events",
                            R.drawable.ic_more_circle to "",
                        ),
                    )
                }
            }

            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    ServiceSection(
                        title = "Insurance",
                        items = listOf(
                            R.drawable.ic_insurance_life to "Super Term Life",
                            R.drawable.ic_insurance_health to "Sahara Health",
                            R.drawable.ic_insurance_business to "Business Care",
                            R.drawable.ic_more_circle to "",
                        ),
                    )
                }
            }

            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    ServiceSection(
                        title = "Financial Payments",
                        items = listOf(
                            R.drawable.ic_mero_share to "Mero Share & DEMAT",
                            R.drawable.ic_atm_withdraw to "ATM Withdraw",
                            R.drawable.ic_credit_card to "Credit Card",
                            R.drawable.ic_more_circle to "",
                        ),
                    )
                }
            }

            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    LoanInvestmentSection()
                }
            }

            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    ServiceSection(
                        title = "Agent Services",
                        items = listOf(
                            R.drawable.ic_create_customer to "Create Customer",
                            R.drawable.ic_sim_order to "SIM Order",
                            R.drawable.ic_become_merchant to "Become a Merchant",
                            R.drawable.ic_easyloan to "easyloan",
                        ),
                        columns = 4,
                    )
                }
            }

            // Hotel Bookings? banner matching homepage-3-scroll
            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    Panel(contentPadding = 0.dp) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Color(0xFF0A4D46))
                                .padding(horizontal = 18.dp, vertical = 18.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                AppIcon(R.drawable.ic_hotels, size = 34.dp)
                                Spacer(Modifier.width(10.dp))
                                Column {
                                    Text(
                                        text = "Hotel Bookings?",
                                        color = Color.White,
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                    Text(
                                        text = "अब $appName बाटै",
                                        color = Pal.Green,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = "Stay Anywhere. Book Instantly.",
                                color = Color(0xFFD6F2EC),
                                fontSize = 12.sp,
                            )
                        }
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Pal.Card)
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Hotel Booking",
                                color = Color.White,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.weight(1f),
                            )
                            Text(
                                text = "BOOK NOW",
                                color = Pal.Green,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }

            // Featured Services matching homepage-3-scroll
            item {
                Box(Modifier.padding(horizontal = 16.dp)) {
                    Panel {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Featured Services",
                                color = Color.White,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.weight(1f),
                            )
                            Text("VIEW MORE", color = Pal.Green, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.width(4.dp))
                            AppIcon(R.drawable.ic_chevron_right, size = 14.dp)
                        }
                        Row(Modifier.fillMaxWidth().padding(top = 14.dp)) {
                            listOf(
                                R.drawable.ic_business_qr_request to "Business QR Request",
                                R.drawable.ic_speaker_request to "eSpeaker Request",
                                R.drawable.ic_ntag_request to "N-Tag Request",
                                R.drawable.ic_lm_entrance to "LL.M. Entrance",
                            ).forEach { (icon, label) ->
                                Column(
                                    modifier = Modifier.weight(1f).padding(horizontal = 2.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                ) {
                                    AppIcon(icon, size = 34.dp)
                                    Spacer(Modifier.height(6.dp))
                                    Text(
                                        text = label,
                                        color = Pal.Ink,
                                        fontSize = 11.sp,
                                        lineHeight = 13.sp,
                                        textAlign = TextAlign.Center,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Insurance banner & Merchant Spotlight preview matching homepage-3-scroll
            item {
                Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Panel(containerColor = Pal.Card2) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AppIcon(R.drawable.ic_insurance_health, size = 30.dp)
                            Column(Modifier.padding(start = 12.dp)) {
                                Text("Sahara Health Insurance", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                Text("Protect yourself & family today", color = Pal.Muted, fontSize = 12.sp)
                            }
                        }
                    }

                    Text(
                        text = "Merchant Spotlight",
                        color = Color.White,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        repeat(3) {
                            Column(
                                modifier = Modifier
                                    .width(120.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(Pal.Card)
                                    .padding(12.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                AppIcon(R.drawable.ic_offers, size = 36.dp)
                                Spacer(Modifier.height(8.dp))
                                Text("Rs 100 Discount", color = Pal.Ink, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
            }
        }

        // Right-edge floating LENDING pill (display-only) matching homepage2-scroll / homepage-3-scroll
        if (showFloatingScan) {
            Column(
                modifier = Modifier
                    .align(Alignment.CenterEnd)
                    .clip(RoundedCornerShape(topStart = 8.dp, bottomStart = 8.dp))
                    .background(Pal.Green)
                    .padding(horizontal = 5.dp, vertical = 10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                "LENDING".forEach { ch ->
                    Text(ch.toString(), color = Color.White, fontSize = 9.sp, fontWeight = FontWeight.Bold, lineHeight = 10.sp)
                }
            }

            // Floating "Scan & Pay" pill matching scrolled screenshots
            Row(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(end = 16.dp, bottom = 14.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Pal.Green)
                    .clickable { nav.push(Route.ScanQr()) }
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AppIcon(R.drawable.ic_nav_qr, size = 20.dp)
                Spacer(Modifier.width(8.dp))
                Text("Scan & Pay", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
            }
        }
    }

    if (editPoints) {
        PointsDialog(
            current = me.points,
            onSave = {
                vm.act { setPoints(me.phone, it) }
                editPoints = false
            },
            onClose = { editPoints = false },
        )
    }

    if (showRemittanceInfo) {
        AlertDialog(
            onDismissRequest = { showRemittanceInfo = false },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            textContentColor = Pal.Ink,
            title = { Text("Remittance") },
            text = {
                Text(
                    "International & domestic remittance pickup is simulated offline in this build. " +
                        "Use Receive QR or Load Money to add funds locally."
                )
            },
            confirmButton = {
                TextButton(onClick = { showRemittanceInfo = false }) {
                    Text("OK", color = Pal.Green, fontWeight = FontWeight.Bold)
                }
            },
        )
    }
}

@Composable
private fun RowScope.QuickAction(icon: Int, label: String, onClick: () -> Unit) {
    Column(
        modifier = Modifier
            .weight(1f)
            .clip(RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 6.dp, horizontal = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AppIcon(icon, size = 28.dp)
        Spacer(Modifier.height(6.dp))
        Text(
            text = label,
            color = Pal.Ink,
            fontSize = 11.sp,
            lineHeight = 13.sp,
            textAlign = TextAlign.Center,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
fun ServiceSection(
    title: String,
    items: List<Pair<Int, String>>,
    columns: Int = 4,
) {
    Panel {
        Text(
            text = title,
            color = Color.White,
            fontSize = 15.sp,
            fontWeight = FontWeight.SemiBold,
        )
        items.chunked(columns).forEach { row ->
            Row(Modifier.fillMaxWidth().padding(top = 14.dp)) {
                row.forEach { (icon, label) ->
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .padding(horizontal = 2.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        AppIcon(icon, size = 28.dp)
                        if (label.isNotEmpty()) {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = label,
                                color = Pal.Ink,
                                fontSize = 11.sp,
                                lineHeight = 13.sp,
                                textAlign = TextAlign.Center,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
                repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun LoanInvestmentSection() {
    val grid = listOf(
        R.drawable.ic_easyloan to "easyloan",
        R.drawable.ic_emi to "EMI",
        R.drawable.ic_nepse_tools to "NEPSE Tools",
        R.drawable.ic_investment to "Investment",
        R.drawable.ic_mero_share to "Mero Share & DEMAT",
        R.drawable.ic_nepse_tools to "Broker",
    )
    Panel {
        Text("Loan & Investment", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(10.dp))
        grid.chunked(3).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                row.forEach { (icon, label) ->
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .padding(vertical = 8.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(0.8.dp, Pal.Line, RoundedCornerShape(10.dp))
                            .padding(vertical = 12.dp, horizontal = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        AppIcon(icon, size = 26.dp)
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = label,
                            color = Pal.Ink,
                            fontSize = 11.sp,
                            lineHeight = 13.sp,
                            textAlign = TextAlign.Center,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PointsDialog(current: Double, onSave: (Double) -> Unit, onClose: () -> Unit) {
    var text by remember { mutableStateOf(if (current == 0.0) "" else current.toString()) }
    AlertDialog(
        onDismissRequest = onClose,
        containerColor = Pal.Card,
        titleContentColor = Color.White,
        title = { Text("Edit Fonepoints") },
        text = {
            Field(
                label = "Fonepoints",
                value = text,
                onChange = { text = it.filter { c -> c.isDigit() || c == '.' } },
                keyboard = KeyboardType.Decimal,
            )
        },
        confirmButton = {
            TextButton(onClick = { onSave(text.toDoubleOrNull() ?: 0.0) }) {
                Text("Save", color = Pal.Green, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onClose) {
                Text("Cancel", color = Pal.Muted)
            }
        },
    )
}
