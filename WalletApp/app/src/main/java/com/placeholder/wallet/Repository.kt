package com.placeholder.wallet

import android.content.Context
import kotlinx.serialization.json.Json

/**
 * Repository contract separating UI screens from storage/network details.
 *
 * Currently backed by LocalWalletRepository (device-local SharedPreferences JSON).
 * To connect your Telegram Bot HTTP API or custom backend later, implement
 * WalletRepository with Retrofit/Ktor and swap the instance in WalletViewModel.
 */
interface WalletRepository {
    fun snapshot(): Db

    // Authentication, licence validation & session
    fun activate(phone: String, key: String): Result<Unit>
    fun logout()

    // Global preferences & profile
    fun setHideBalance(hide: Boolean)
    fun updateProfile(
        phone: String,
        name: String,
        newPhone: String,
        email: String,
        address: String,
        photoPath: String?,
    ): Result<Unit>
    fun setPoints(phone: String, points: Double)

    // Security & menu settings
    fun setMpin(phone: String, mpin: String): Result<Unit>
    fun setBiometric(phone: String, enabled: Boolean)
    fun setPermission(phone: String, key: String, enabled: Boolean)
    fun linkBankAccount(phone: String, bankAccount: String): Result<Unit>

    // Money movement
    fun loadMoney(phone: String, amount: Double, via: String, purpose: String = ""): Result<Txn>
    fun transfer(
        from: String,
        target: Target,
        amount: Double,
        purpose: String,
        remarks: String,
        escrow: Boolean = false,
    ): Result<Txn>

    // QR favorites & support tickets
    fun saveFavoriteQr(label: String, raw: String)
    fun removeFavoriteQr(id: String)
    fun raiseIssue(phone: String, txnId: String, category: String, message: String): SupportTicket

    // Admin controls & licence keys with expiry dates
    fun createKey(canLoad: Boolean, validDays: Int? = null): LicenceKey
    fun extendKey(key: String, extraDays: Int): Result<Unit>
    fun revokeKey(key: String)
    fun setUserEnabled(phone: String, enabled: Boolean)
    fun setUserCanLoad(phone: String, canLoad: Boolean)
    fun setUserBalance(phone: String, balance: Double)
}

class LocalWalletRepository(context: Context) : WalletRepository {
    private val prefs = context.getSharedPreferences("wallet_db", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    // Load saved JSON database on startup or fall back to a fresh default Db
    private var db: Db = prefs.getString("db", null)
        ?.let { runCatching { json.decodeFromString(Db.serializer(), it) }.getOrNull() } ?: Db()

    private fun save() {
        prefs.edit().putString("db", json.encodeToString(Db.serializer(), db)).apply()
    }

    private fun <T> fail(message: String): Result<T> = Result.failure(Exception(message))
    private fun newId() = "1" + System.currentTimeMillis().toString(36).uppercase().takeLast(5) + (10..99).random()
    private fun user(phone: String) = db.users.firstOrNull { it.phone == phone }
    private fun putUser(u: User) {
        db = db.copy(users = db.users.map { if (it.phone == u.phone) u else it })
    }

    override fun snapshot(): Db = db

    /**
     * Activates a new user or signs in / renews an existing user.
     * Supports both local Admin keys (`ADMIN-0001`, `KEY-...`) and signed Telegram Bot tokens (`TG1-...`).
     * Enforces revocation and expiration dates, and allows renewing an expired user with a fresh key.
     */
    override fun activate(phone: String, key: String): Result<Unit> {
        val p = phone.trim()
        val k = key.trim().uppercase()
        if (!Regex("\\d{6,15}").matches(p)) return fail("Enter a valid mobile number (6-15 digits)")
        if (k.isEmpty()) return fail("Enter a licence key or Telegram token")

        val now = System.currentTimeMillis()
        var lk = db.keys.firstOrNull { it.key == k }

        // If key starts with TG1- and isn't registered locally yet, verify Telegram HMAC signature & expiry
        if (lk == null && k.startsWith("TG1-")) {
            val parsed = TelegramLicenceToken.parseAndVerify(k, now).getOrElse {
                return fail(it.message ?: "Invalid Telegram token")
            }
            val imported = LicenceKey(
                key = parsed.rawToken,
                canLoad = parsed.canLoad,
                isAdmin = false,
                active = true,
                expiresAt = parsed.expiresAtMillis,
                issuedVia = "TELEGRAM",
            )
            db = db.copy(keys = db.keys + imported)
            lk = imported
        }

        if (lk == null) return fail("Invalid licence key or token")
        if (!lk.active) return fail("This licence key has been revoked")
        if (lk.isExpired(now)) return fail("This licence key has expired")

        val existing = user(p)
        if (existing != null) {
            if (!existing.enabled) return fail("This account has been disabled by the admin")

            // Case 1: Logging back in with the same key/token (only if still valid)
            if (existing.keyUsed == k) {
                db = db.copy(
                    session = p,
                    users = db.users.map {
                        if (it.phone == p) it.copy(licenceExpiresAt = lk.expiresAt) else it
                    },
                )
                save()
                return Result.success(Unit)
            }

            // Case 2: Renewing an existing account (e.g. after licence expired) using a fresh unused key/token
            if (lk.usedBy != null) return fail("This licence key is already used by another account")
            val renewed = existing.copy(
                keyUsed = k,
                licenceExpiresAt = lk.expiresAt,
                canLoad = existing.canLoad || lk.canLoad,
                isAdmin = existing.isAdmin || lk.isAdmin,
            )
            db = db.copy(
                users = db.users.map { if (it.phone == p) renewed else it },
                keys = db.keys.map { if (it.key == k) it.copy(usedBy = p) else it },
                session = p,
            )
            save()
            return Result.success(Unit)
        }

        if (lk.usedBy != null) return fail("This licence key is already used")
        val u = User(
            phone = p,
            name = "User " + p.takeLast(4),
            isAdmin = lk.isAdmin,
            canLoad = lk.canLoad,
            keyUsed = k,
            licenceExpiresAt = lk.expiresAt,
        )
        db = db.copy(
            users = db.users + u,
            keys = db.keys.map { if (it.key == k) it.copy(usedBy = p) else it },
            session = p,
        )
        save()
        return Result.success(Unit)
    }

    override fun logout() {
        db = db.copy(session = null)
        save()
    }

    override fun setHideBalance(hide: Boolean) {
        db = db.copy(hideBalance = hide)
        save()
    }

    override fun updateProfile(
        phone: String,
        name: String,
        newPhone: String,
        email: String,
        address: String,
        photoPath: String?,
    ): Result<Unit> {
        val u = user(phone) ?: return fail("User not found")
        val np = newPhone.trim()
        val nn = name.trim()
        if (nn.isBlank()) return fail("Name can't be empty")
        if (!Regex("\\d{6,15}").matches(np)) return fail("Enter a valid mobile number (6-15 digits)")
        if (np != phone && user(np) != null) return fail("That number is already registered")

        val nu = u.copy(
            phone = np,
            name = nn,
            email = email.trim(),
            address = address.trim(),
            photoPath = photoPath ?: u.photoPath,
        )
        db = db.copy(
            users = db.users.map { if (it.phone == phone) nu else it },
            keys = db.keys.map { if (it.usedBy == phone) it.copy(usedBy = np) else it },
            txns = db.txns.map { t ->
                val isSelfTarget = (t.kind == Kind.WALLET || t.kind == Kind.LOAD) && t.toRef == phone
                t.copy(
                    fromPhone = if (t.fromPhone == phone) np else t.fromPhone,
                    fromName = if (t.fromPhone == phone) nu.name else t.fromName,
                    toRef = if (isSelfTarget) np else t.toRef,
                    toName = if (isSelfTarget) nu.name else t.toName,
                )
            },
            tickets = db.tickets.map { tk ->
                if (tk.phone == phone) tk.copy(phone = np) else tk
            },
            session = if (db.session == phone) np else db.session,
        )
        save()
        return Result.success(Unit)
    }

    override fun setPoints(phone: String, points: Double) {
        user(phone)?.let {
            putUser(it.copy(points = points.coerceAtLeast(0.0)))
            save()
        }
    }

    override fun setMpin(phone: String, mpin: String): Result<Unit> {
        val u = user(phone) ?: return fail("User not found")
        val clean = mpin.trim()
        if (clean.isNotEmpty() && !Regex("\\d{4}").matches(clean)) {
            return fail("MPIN must be 4 digits (or leave empty to disable)")
        }
        putUser(u.copy(mpin = clean))
        save()
        return Result.success(Unit)
    }

    override fun setBiometric(phone: String, enabled: Boolean) {
        user(phone)?.let {
            putUser(it.copy(biometricEnabled = enabled))
            save()
        }
    }

    override fun setPermission(phone: String, key: String, enabled: Boolean) {
        user(phone)?.let { u ->
            putUser(u.copy(permissions = u.permissions + (key to enabled)))
            save()
        }
    }

    override fun linkBankAccount(phone: String, bankAccount: String): Result<Unit> {
        val u = user(phone) ?: return fail("User not found")
        val clean = bankAccount.trim()
        if (clean.isEmpty()) return fail("Enter bank and account details")
        if (u.linkedBanks.contains(clean)) return fail("Bank account already linked")
        putUser(u.copy(linkedBanks = u.linkedBanks + clean))
        save()
        return Result.success(Unit)
    }

    override fun loadMoney(phone: String, amount: Double, via: String, purpose: String): Result<Txn> {
        val u = user(phone) ?: return fail("User not found")
        if (!u.canLoad) return fail("Your account is not licensed to load money")
        if (amount <= 0.0) return fail("Enter an amount")

        val after = u.balance + amount
        val t = Txn(
            id = newId(),
            kind = Kind.LOAD,
            fromPhone = phone,
            fromName = u.name,
            toName = u.name,
            toRef = phone,
            amount = amount,
            purpose = purpose,
            via = via,
            ts = System.currentTimeMillis(),
            fromAfter = after,
            toAfter = after,
        )
        putUser(u.copy(balance = after))
        db = db.copy(txns = db.txns + t)
        save()
        return Result.success(t)
    }

    override fun transfer(
        from: String,
        target: Target,
        amount: Double,
        purpose: String,
        remarks: String,
        escrow: Boolean,
    ): Result<Txn> {
        val u = user(from) ?: return fail("User not found")
        if (amount <= 0.0) return fail("Enter an amount")
        if (amount > u.balance) return fail("Insufficient balance")

        val rcv: User? = if (target.kind == Kind.WALLET) {
            if (target.ref == from) return fail("You can't send money to yourself")
            user(target.ref) ?: return fail("No account found for that number")
        } else null

        val t = Txn(
            id = newId(),
            kind = target.kind,
            fromPhone = from,
            fromName = u.name,
            toName = rcv?.name ?: target.name,
            toRef = target.ref,
            bank = target.bank,
            amount = amount,
            purpose = purpose,
            remarks = remarks,
            via = target.kind,
            escrow = escrow,
            ts = System.currentTimeMillis(),
            fromAfter = u.balance - amount,
            toAfter = (rcv?.balance ?: 0.0) + amount,
        )
        putUser(u.copy(balance = u.balance - amount))
        if (rcv != null) putUser(rcv.copy(balance = rcv.balance + amount))
        db = db.copy(txns = db.txns + t)
        save()
        return Result.success(t)
    }

    override fun saveFavoriteQr(label: String, raw: String) {
        val clean = raw.trim()
        if (clean.isEmpty() || db.favoriteQrs.any { it.raw == clean }) return
        val fav = FavoriteQr(id = newId(), label = label.ifBlank { "Saved QR" }, raw = clean)
        db = db.copy(favoriteQrs = db.favoriteQrs + fav)
        save()
    }

    override fun removeFavoriteQr(id: String) {
        db = db.copy(favoriteQrs = db.favoriteQrs.filterNot { it.id == id })
        save()
    }

    override fun raiseIssue(phone: String, txnId: String, category: String, message: String): SupportTicket {
        val ticket = SupportTicket(
            id = "SUP-" + newId(),
            txnId = txnId,
            phone = phone,
            category = category.ifBlank { "Transaction Issue" },
            message = message.ifBlank { "Issue reported for transaction $txnId" },
            ts = System.currentTimeMillis(),
        )
        db = db.copy(tickets = db.tickets + ticket)
        save()
        return ticket
    }

    override fun createKey(canLoad: Boolean, validDays: Int?): LicenceKey {
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        val exp = validDays?.takeIf { it > 0 }?.let { System.currentTimeMillis() + it * 86_400_000L }
        val k = LicenceKey(
            key = "KEY-" + (1..6).map { chars.random() }.joinToString(""),
            canLoad = canLoad,
            expiresAt = exp,
            issuedVia = "ADMIN",
        )
        db = db.copy(keys = db.keys + k)
        save()
        return k
    }

    override fun extendKey(key: String, extraDays: Int): Result<Unit> {
        if (extraDays <= 0) return fail("Days must be > 0")
        val lk = db.keys.firstOrNull { it.key == key } ?: return fail("Key not found")
        val base = maxOf(lk.expiresAt ?: System.currentTimeMillis(), System.currentTimeMillis())
        val nextExp = base + extraDays * 86_400_000L
        db = db.copy(
            keys = db.keys.map { if (it.key == key) it.copy(expiresAt = nextExp, active = true) else it },
            users = db.users.map { if (it.keyUsed == key) it.copy(licenceExpiresAt = nextExp) else it },
        )
        save()
        return Result.success(Unit)
    }

    override fun revokeKey(key: String) {
        db = db.copy(keys = db.keys.map { if (it.key == key) it.copy(active = false) else it })
        save()
    }

    override fun setUserEnabled(phone: String, enabled: Boolean) {
        user(phone)?.let {
            putUser(it.copy(enabled = enabled))
            save()
        }
    }

    override fun setUserCanLoad(phone: String, canLoad: Boolean) {
        user(phone)?.let {
            putUser(it.copy(canLoad = canLoad))
            save()
        }
    }

    override fun setUserBalance(phone: String, balance: Double) {
        user(phone)?.let {
            putUser(it.copy(balance = balance.coerceAtLeast(0.0)))
            save()
        }
    }
}
