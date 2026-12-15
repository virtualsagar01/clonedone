package com.placeholder.wallet

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.viewmodel.compose.viewModel

/**
 * Single-activity Compose entry point.
 *
 * Routing rules:
 * - If no session exists or the active user's licence has expired/revoked -> ActivationScreen.
 * - If admin turned off `enabled` for the user -> BlockedScreen.
 * - Otherwise -> MainHost with ViewModel-backed navigation and 5-slot BottomBar.
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { WalletTheme { AppRoot() } }
    }
}

@Composable
fun AppRoot() {
    val vm: WalletViewModel = viewModel()
    val lifecycleOwner = LocalLifecycleOwner.current

    // Re-check licence expiry whenever the user resumes the app (without ever logging out valid keys)
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                vm.refresh()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val me = vm.me
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .systemBarsPadding(),
    ) {
        when {
            me == null || vm.isSessionExpired(me) -> ActivationScreen(vm)
            !me.enabled -> BlockedScreen(vm)
            else -> MainHost(vm, me)
        }
    }
}

@Composable
fun MainHost(vm: WalletViewModel, me: User) {
    val nav = vm.nav
    val route = nav.current
    BackHandler(enabled = nav.stack.size > 1) { nav.pop() }

    Column(Modifier.fillMaxSize()) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentAlignment = Alignment.TopCenter,
        ) {
            Box(Modifier.widthIn(max = 600.dp).fillMaxSize()) {
                when (route) {
                    is Route.Home -> HomeScreen(vm, me, nav)
                    is Route.Statement -> StatementScreen(vm, me, nav)
                    is Route.Help -> HelpScreen(vm, me, nav)
                    is Route.Menu -> MenuScreen(vm, me, nav)
                    is Route.Profile -> ProfileScreen(vm, me, nav)
                    is Route.EditProfile -> EditProfileScreen(vm, me, nav)
                    is Route.Admin -> AdminScreen(vm, nav)
                    is Route.LoadMoney -> LoadMoneyScreen(vm, me, nav)
                    is Route.LoadVia -> LoadViaScreen(nav)
                    is Route.LoadCard -> LoadCardScreen(vm, me, route.intl, nav)
                    is Route.Send -> SendScreen(vm, me, route.bank, nav)
                    is Route.SendAmount -> SendAmountScreen(vm, me, route.target, nav, route.initialAmount)
                    is Route.SendDetails -> SendDetailsScreen(vm, me, route, nav)
                    is Route.Confirm -> ConfirmScreen(vm, me, route, nav)
                    is Route.Success -> SuccessScreen(route.txn, nav)
                    is Route.TxnDetail -> TxnDetailScreen(vm, route.id, nav)
                    is Route.ScanQr -> ScanQrScreen(vm, me, route.sheetTab, nav)
                    is Route.ScanResult -> ScanResultScreen(vm, route.raw, nav)
                }
            }
        }
        val isTab = route is Route.Home || route is Route.Statement || route is Route.Help || route is Route.Menu
        if (isTab) {
            BottomBar(route, nav) { nav.push(Route.ScanQr()) }
        }
    }
}

@Composable
fun BottomBar(current: Route, nav: Nav, onScan: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Pal.Card)
            .padding(top = 6.dp, bottom = 8.dp),
        verticalAlignment = Alignment.Bottom,
    ) {
        NavTab(R.drawable.ic_nav_home, "Home", current is Route.Home) { nav.tab(Route.Home) }
        NavTab(R.drawable.ic_nav_statement, "Statement", current is Route.Statement) { nav.tab(Route.Statement) }
        Box(Modifier.weight(1f).height(44.dp)) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .offset(y = (-16).dp)
                    .size(58.dp)
                    .clip(CircleShape)
                    .background(Pal.Green)
                    .border(2.dp, Pal.Bg, CircleShape)
                    .clickable(onClick = onScan),
                contentAlignment = Alignment.Center,
            ) {
                AppIcon(R.drawable.ic_nav_qr, size = 28.dp)
            }
        }
        NavTab(R.drawable.ic_nav_support, "Support", current is Route.Help) { nav.tab(Route.Help) }
        NavTab(R.drawable.ic_nav_more, "More", current is Route.Menu) { nav.tab(Route.Menu) }
    }
}

@Composable
private fun RowScope.NavTab(icon: Int, label: String, selected: Boolean, onClick: () -> Unit) {
    Column(
        modifier = Modifier
            .weight(1f)
            .clickable(onClick = onClick)
            .padding(vertical = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AppIcon(icon, size = 22.dp)
        Spacer(Modifier.height(2.dp))
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
            color = if (selected) Pal.Green else Pal.Muted,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
