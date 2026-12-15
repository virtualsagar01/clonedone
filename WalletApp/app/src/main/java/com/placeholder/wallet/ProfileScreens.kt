package com.placeholder.wallet

import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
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

/**
 * Profile & Edit Profile screens matching profilepreview.png & profilepreview-balancetoggle.png.
 */

@Composable
fun ProfileScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val appName = stringResource(R.string.app_name)
    val hide = vm.db.hideBalance
    var editPoints by remember { mutableStateOf(false) }
    var infoDialog by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = { nav.pop() }) {
                AppIcon(R.drawable.ic_back, size = 22.dp)
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(Modifier.size(118.dp)) {
                Avatar(me, 108.dp, showBorder = false, modifier = Modifier.align(Alignment.Center))
                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(Pal.Card2)
                        .clickable { nav.push(Route.EditProfile) },
                    contentAlignment = Alignment.Center,
                ) { AppIcon(R.drawable.ic_edit_pencil, size = 18.dp) }
                Row(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Pal.BadgeGreenBg)
                        .padding(horizontal = 10.dp, vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    AppIcon(R.drawable.ic_verified, size = 13.dp)
                    Spacer(Modifier.width(4.dp))
                    Text("Verified", color = Pal.BadgeGreenInk, fontSize = 11.sp, fontWeight = FontWeight.Medium)
                }
            }

            Spacer(Modifier.height(10.dp))
            Text(
                text = me.name,
                color = Color.White,
                fontSize = 18.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(2.dp))
            Text(me.phone, color = Pal.Ink, fontSize = 14.sp)
            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(14.dp))
                    .background(Pal.BadgeGreenBg)
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AppIcon(R.drawable.ic_verified, size = 13.dp)
                Spacer(Modifier.width(5.dp))
                Text(if (me.isAdmin) "ADMIN" else "ACTIVE", color = Pal.BadgeGreenInk, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }

            Spacer(Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                AppIcon(R.drawable.ic_point, size = 16.dp)
                Spacer(Modifier.width(6.dp))
                Text("$appName Point", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            }

            Spacer(Modifier.height(14.dp))

            Panel {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        modifier = Modifier.weight(1f).clickable { vm.act { setHideBalance(!hide) } },
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        AppIcon(R.drawable.ic_wallet, size = 24.dp)
                        Column(Modifier.padding(start = 10.dp)) {
                            Text(
                                text = if (hide) "NPR XXXX.XX" else money(me.balance),
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text("Balance", color = Pal.Muted, fontSize = 12.sp)
                        }
                    }

                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { editPoints = true }
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.End,
                    ) {
                        AppIcon(R.drawable.ic_reward, size = 22.dp)
                        Column(Modifier.padding(start = 8.dp)) {
                            Text(
                                text = if (hide) "XXXX.XX" else num(me.points),
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text("Fonepoints", color = Pal.Muted, fontSize = 12.sp)
                        }
                        Spacer(Modifier.width(6.dp))
                        AppIcon(R.drawable.ic_chevron_right, size = 16.dp)
                    }
                }
            }

            Spacer(Modifier.height(14.dp))

            Panel {
                ProfileRow(R.drawable.ic_my_information, "My Information", "View your personal details") {
                    nav.push(Route.EditProfile)
                }
                HorizontalDivider(color = Pal.Line)
                ProfileRow(R.drawable.ic_devices, "Devices & Credentials", "Manage your devices, credentials & notification IDs") {
                    infoDialog = "Devices & Credentials" to
                        "Mobile: ${me.phone}\nLicence Key: ${me.keyUsed}\nMPIN: ${if (me.mpin.isEmpty()) "Not Set" else "Active"}"
                }
                HorizontalDivider(color = Pal.Line)
                ProfileRow(R.drawable.ic_bank_accounts, "Bank Accounts", "Manage your linked and saved bank accounts") {
                    infoDialog = "Bank Accounts" to if (me.linkedBanks.isEmpty()) {
                        "No linked bank accounts yet. Add one via Load Money -> Link another account."
                    } else {
                        "Linked Accounts:\n• " + me.linkedBanks.joinToString("\n• ")
                    }
                }
                HorizontalDivider(color = Pal.Line)
                ProfileRow(R.drawable.ic_transaction_limits, "Transaction Limits", "View your transaction limits") {
                    infoDialog = "Transaction Limits" to "Per Transaction: NPR 25,000.00\nDaily: NPR 100,000.00"
                }
                HorizontalDivider(color = Pal.Line)
                ProfileRow(R.drawable.ic_offers, "Offers & Promocodes", "View all offers & available promocodes") {
                    infoDialog = "Offers & Promocodes" to "No active promo codes currently applied."
                }
            }

            Spacer(Modifier.height(24.dp))
        }
    }

    if (editPoints) {
        var text by remember { mutableStateOf(if (me.points == 0.0) "" else me.points.toString()) }
        AlertDialog(
            onDismissRequest = { editPoints = false },
            containerColor = Pal.Card,
            titleContentColor = Color.White,
            title = { Text("Edit Fonepoints") },
            text = {
                Field("Fonepoints", text, { text = it.filter { c -> c.isDigit() || c == '.' } }, keyboard = KeyboardType.Decimal)
            },
            confirmButton = {
                TextButton(onClick = {
                    vm.act { setPoints(me.phone, text.toDoubleOrNull() ?: 0.0) }
                    editPoints = false
                }) { Text("Save", color = Pal.Green, fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { editPoints = false }) { Text("Cancel", color = Pal.Muted) }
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
            confirmButton = { TextButton(onClick = { infoDialog = null }) { Text("OK", color = Pal.Green) } },
        )
    }
}

@Composable
private fun ProfileRow(icon: Int, title: String, sub: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AppIcon(icon, size = 28.dp)
        Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
            Text(title, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            Spacer(Modifier.height(2.dp))
            Text(sub, color = Pal.Muted, fontSize = 12.sp, lineHeight = 16.sp)
        }
    }
}

@Composable
fun EditProfileScreen(vm: WalletViewModel, me: User, nav: Nav) {
    val ctx = LocalContext.current
    var name by remember(me.phone) { mutableStateOf(me.name) }
    var phone by remember(me.phone) { mutableStateOf(me.phone) }
    var email by remember(me.phone) { mutableStateOf(me.email) }
    var address by remember(me.phone) { mutableStateOf(me.address) }
    var photo by remember(me.phone) { mutableStateOf<String?>(null) }
    var err by remember { mutableStateOf("") }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) photo = copyPhoto(ctx, uri, me.phone)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("My Information", { nav.pop() })
        Column(
            modifier = Modifier.padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Avatar(
                user = me.copy(photoPath = photo ?: me.photoPath),
                size = 110.dp,
                modifier = Modifier.clickable { picker.launch("image/*") },
            )
            Text("Tap the photo to change it", color = Pal.Muted, fontSize = 12.sp)
            Field("Full name", name, { name = it; err = "" })
            Field("Mobile number", phone, { phone = it.filter(Char::isDigit); err = "" }, keyboard = KeyboardType.Phone)
            Field("Email", email, { email = it; err = "" }, keyboard = KeyboardType.Email)
            Field("Address", address, { address = it; err = "" })
            if (err.isNotEmpty()) Text(err, color = Pal.Red, fontSize = 13.sp, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(6.dp))
            GreenButton("Save") {
                vm.act { updateProfile(me.phone, name, phone, email, address, photo) }
                    .onSuccess {
                        Toast.makeText(ctx, "Profile updated", Toast.LENGTH_SHORT).show()
                        nav.pop()
                    }
                    .onFailure { err = it.message ?: "Failed" }
            }
        }
    }
}
