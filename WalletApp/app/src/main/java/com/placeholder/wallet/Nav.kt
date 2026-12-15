package com.placeholder.wallet

import androidx.compose.runtime.mutableStateListOf

sealed interface Route {
    data object Home : Route
    data object Statement : Route
    data object Help : Route
    data object Menu : Route
    data object Profile : Route
    data object EditProfile : Route
    data object Admin : Route
    data object LoadMoney : Route
    data object LoadVia : Route
    data class LoadCard(val intl: Boolean) : Route
    data class Send(val bank: Boolean) : Route
    data class SendAmount(val target: Target, val initialAmount: Double = 0.0) : Route
    data class SendDetails(val target: Target, val amount: Double = 0.0, val escrow: Boolean = false) : Route
    data class Confirm(
        val target: Target,
        val amount: Double,
        val purpose: String,
        val remarks: String,
        val escrow: Boolean = false,
    ) : Route
    data class Success(val txn: Txn) : Route
    data class TxnDetail(val id: String) : Route
    data class ScanQr(val sheetTab: Int = -1) : Route
    data class ScanResult(val raw: String) : Route
}

class Nav {
    val stack = mutableStateListOf<Route>(Route.Home)
    val current: Route get() = stack.last()
    fun push(r: Route) {
        stack.add(r)
    }

    fun pop() {
        if (stack.size > 1) stack.removeAt(stack.lastIndex)
    }

    fun replaceTop(r: Route) {
        stack[stack.lastIndex] = r
    }

    fun toHome() {
        stack.clear()
        stack.add(Route.Home)
    }

    fun tab(r: Route) {
        stack.clear()
        stack.add(Route.Home)
        if (r != Route.Home) stack.add(r)
    }
}
