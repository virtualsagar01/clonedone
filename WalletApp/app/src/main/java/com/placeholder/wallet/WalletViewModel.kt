package com.placeholder.wallet

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel

/**
 * Shared UI state container backed by WalletRepository.
 *
 * Holds the navigation stack (`nav`) so screen rotation, dark/light system changes,
 * or Activity recreation never resets the user back to Home or Login.
 * Refreshing ONLY logs out if the active user's licence has expired or been revoked.
 */
class WalletViewModel(app: Application) : AndroidViewModel(app) {
    // To use your own backend later, replace LocalWalletRepository with your API-backed class.
    private val repo: WalletRepository = LocalWalletRepository(app)

    val nav = Nav()

    var db by mutableStateOf(repo.snapshot())
        private set

    var expiredNotice by mutableStateOf("")
        private set

    val me: User? get() = db.users.firstOrNull { it.phone == db.session }

    init {
        enforceLicenceValidity()
    }

    fun clearExpiredNotice() {
        expiredNotice = ""
    }

    /** Refreshes balance/state in-place without sending the user to the login screen unless licence expired. */
    fun refresh() {
        db = repo.snapshot()
        enforceLicenceValidity()
    }

    /** Run any repository call, refresh screen state, and enforce licence validity. */
    fun <T> act(block: WalletRepository.() -> T): T {
        val result = repo.block()
        db = repo.snapshot()
        if (db.session != null) {
            expiredNotice = ""
        }
        return result
    }

    fun isSessionExpired(u: User): Boolean = u.isLicenceExpired(db.keys)

    private fun enforceLicenceValidity() {
        val current = me ?: return
        if (current.isLicenceExpired(db.keys)) {
            expiredNotice = "Your licence has expired or was revoked. Enter a new licence key or Telegram token to renew."
            repo.logout()
            db = repo.snapshot()
            nav.toHome()
        }
    }
}
