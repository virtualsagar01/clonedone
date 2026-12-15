package com.placeholder.wallet

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Activation / Login and Blocked screens.
 *
 * Login requires only mobile number + licence key (or signed Telegram Bot token `TG1-...`).
 * Users stay logged in across app restarts and balance refreshes; they only return here
 * when they explicitly log out or when their licence expires / is revoked.
 */
@Composable
fun ActivationScreen(vm: WalletViewModel) {
    var phone by remember { mutableStateOf("") }
    var key by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg),
        contentAlignment = Alignment.TopCenter,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 460.dp)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(44.dp))
            AppIcon(R.drawable.ic_logo, size = 88.dp)
            Spacer(Modifier.height(12.dp))
            Text(
                text = stringResource(R.string.app_name),
                color = Pal.Green,
                fontSize = 30.sp,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Enter your mobile number and licence key or Telegram token",
                color = Pal.Muted,
                fontSize = 14.sp,
                textAlign = TextAlign.Center,
            )

            if (vm.expiredNotice.isNotEmpty()) {
                Spacer(Modifier.height(16.dp))
                NoticeBanner(vm.expiredNotice)
            }

            Spacer(Modifier.height(24.dp))
            Field(
                label = "Mobile number",
                value = phone,
                onChange = { phone = it.filter(Char::isDigit); err = "" },
                keyboard = KeyboardType.Phone,
            )
            Spacer(Modifier.height(12.dp))
            Field(
                label = "Licence key / Telegram token",
                value = key,
                onChange = { key = it.uppercase(); err = "" },
            )
            if (err.isNotEmpty()) {
                Text(
                    text = err,
                    color = Pal.Red,
                    fontSize = 13.sp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                )
            }
            Spacer(Modifier.height(18.dp))
            GreenButton("Activate / Login") {
                vm.act { activate(phone, key) }
                    .onSuccess {
                        vm.clearExpiredNotice()
                        vm.nav.toHome()
                    }
                    .onFailure { err = it.message ?: "Activation failed" }
            }
        }
    }
}

@Composable
fun BlockedScreen(vm: WalletViewModel) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "This app has been switched off for your account by the admin.",
            color = Pal.Ink,
            fontSize = 16.sp,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(20.dp))
        GhostButton("Log out", modifier = Modifier.widthIn(max = 360.dp)) {
            vm.act { logout() }
            vm.nav.toHome()
        }
    }
}
