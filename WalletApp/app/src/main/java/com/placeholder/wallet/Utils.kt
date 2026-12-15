package com.placeholder.wallet

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.provider.ContactsContract
import android.provider.MediaStore
import android.widget.Toast
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import java.io.File
import java.net.URLDecoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Shared utility helpers for banks, purposes, QR encode/decode (JSON, EMVCo/Fonepay TLV,
 * URL/phone), contacts, clipboard, image saving, CSV statement export, and PDF receipt generation.
 */

val BANKS = listOf(
    "Agricultural Development Bank Ltd.",
    "Best Finance Company Ltd.",
    "Central Finance Ltd.",
    "Citizens Bank Intl. Ltd",
    "Everest Bank Ltd.",
    "Excel Development Bank Ltd.",
    "Garima Bikas Bank Ltd.",
    "Global IME Bank Ltd.",
    "Goodwill Finance Ltd.",
    "Green Development Bank Ltd.",
    "Guheswori Merchant Banking & Finance Ltd.",
    "Gurkhas Finance Ltd.",
    "Himalayan Bank Ltd.",
    "ICFC Finance Ltd.",
    "Jyoti Bikas Bank Ltd.",
    "Kamana Sewa Bikas Bank Ltd.",
    "Kumari Bank Ltd.",
    "Laxmi Sunrise Bank Ltd.",
    "Lumbini Bikas Bank Ltd.",
    "Machhapuchchhre Bank Ltd.",
    "Mahalaxmi Bikas Bank Ltd.",
    "Manjushree Finance Ltd.",
    "Miteri Development Bank Ltd.",
    "Muktinath Bikas Bank Ltd.",
    "Nabil Bank Ltd.",
    "Nepal Bank Ltd.",
    "Nepal Investment Mega Bank Ltd.",
    "Nepal SBI Bank Ltd.",
    "NIC Asia Bank Ltd.",
    "NMB Bank Ltd.",
    "Pokhara Finance Ltd.",
    "Prabhu Bank Ltd.",
    "Prime Commercial Bank Ltd.",
    "Progressive Finance Ltd.",
    "Rastriya Banijya Bank Ltd.",
    "Reliance Finance Ltd.",
    "Sanima Bank Ltd.",
    "Saptakoshi Development Bank Ltd.",
    "Shangrila Development Bank Ltd.",
    "Shine Resunga Development Bank Ltd.",
    "Shree Investment Finance Co. Ltd.",
    "Siddhartha Bank Ltd.",
    "Sindhu Bikas Bank Ltd.",
    "Standard Chartered Bank Nepal Ltd.",
)

val PURPOSES = listOf(
    "Bill sharing",
    "Family Expenses",
    "Groceries",
    "Lend/Borrow",
    "Personal Use",
    "Ride Sharing",
)

/** Masks the first word of a receiver name (e.g. "Dipa Rimal" -> "Di*** Rimal") like the screenshots. */
fun maskName(name: String): String {
    val parts = name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    if (parts.isEmpty()) return "-"
    val first = parts[0]
    val maskedFirst = if (first.length <= 2) first else first.take(2) + "*".repeat((first.length - 2).coerceAtLeast(3))
    return if (parts.size == 1) maskedFirst else "$maskedFirst ${parts.drop(1).joinToString(" ")}"
}

fun copyToClipboard(ctx: Context, label: String, value: String) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
    cm.setPrimaryClip(ClipData.newPlainText(label, value))
    Toast.makeText(ctx, "Copied $value", Toast.LENGTH_SHORT).show()
}

/** Reads the phone number out of an Android contact picker result URI without needing READ_CONTACTS. */
fun readPickedPhone(ctx: Context, uri: Uri): String? = runCatching {
    ctx.contentResolver.query(
        uri,
        arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER),
        null,
        null,
        null,
    )?.use { cursor ->
        if (cursor.moveToFirst()) {
            val raw = cursor.getString(0) ?: ""
            val digits = raw.filter(Char::isDigit)
            if (digits.startsWith("977") && digits.length > 10) digits.removePrefix("977") else digits
        } else null
    }
}.getOrNull()

/** Encodes text (JSON payload) into a crisp square Bitmap QR code using ZXing. */
fun qrBitmap(text: String, size: Int = 720): Bitmap {
    val m = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, size, size)
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    for (x in 0 until size) {
        for (y in 0 until size) {
            bmp.setPixel(x, y, if (m[x, y]) android.graphics.Color.BLACK else android.graphics.Color.WHITE)
        }
    }
    return bmp
}

/** Saves a Bitmap PNG to the device's Pictures/Wallet folder via MediaStore (API 29+). */
fun saveBitmap(ctx: Context, bmp: Bitmap, name: String): Boolean = runCatching {
    val cv = ContentValues().apply {
        put(MediaStore.Images.Media.DISPLAY_NAME, "$name.png")
        put(MediaStore.Images.Media.MIME_TYPE, "image/png")
        put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Wallet")
    }
    val uri = ctx.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv)!!
    ctx.contentResolver.openOutputStream(uri)!!.use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
}.isSuccess

/** Exports a transaction receipt as a real PDF into Downloads/Wallet via Android's PdfDocument. */
fun exportTxnPdf(ctx: Context, t: Txn, appName: String): Boolean = runCatching {
    val doc = PdfDocument()
    val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
    val page = doc.startPage(pageInfo)
    val canvas = page.canvas

    val titlePaint = Paint().apply { textSize = 20f; isFakeBoldText = true; color = android.graphics.Color.BLACK }
    val labelPaint = Paint().apply { textSize = 12f; color = android.graphics.Color.DKGRAY }
    val valPaint = Paint().apply { textSize = 13f; isFakeBoldText = true; color = android.graphics.Color.BLACK }

    var y = 60f
    canvas.drawText("$appName Transaction Receipt", 48f, y, titlePaint); y += 34f
    val fmt = SimpleDateFormat("yyyy-MM-dd hh:mm a", Locale.US)

    val rows = listOf(
        "Transaction Code" to t.id,
        "Date" to fmt.format(Date(t.ts)),
        "Status" to "COMPLETE",
        "Type" to t.kind,
        "Amount" to "NPR ${num(t.amount)}",
        "Sender" to "${t.fromName} (${t.fromPhone})",
        "Receiver" to "${t.toName} (${t.toRef})",
        "Bank / Via" to t.bank.ifBlank { t.via.ifBlank { "-" } },
        "Purpose" to t.purpose.ifBlank { "-" },
        "Remarks" to t.remarks.ifBlank { "-" },
    )
    rows.forEach { (k, v) ->
        canvas.drawText("$k:", 48f, y, labelPaint)
        canvas.drawText(v, 200f, y, valPaint)
        y += 26f
    }
    doc.finishPage(page)

    val cv = ContentValues().apply {
        put(MediaStore.Downloads.DISPLAY_NAME, "Receipt_${t.id}.pdf")
        put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
        put(MediaStore.Downloads.RELATIVE_PATH, "Download/Wallet")
    }
    val uri = ctx.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv)!!
    ctx.contentResolver.openOutputStream(uri)!!.use { doc.writeTo(it) }
    doc.close()
}.isSuccess

/** Exports filtered transactions to a spreadsheet-compatible CSV file in Downloads/Wallet. */
fun exportStatementCsv(ctx: Context, txns: List<Txn>, me: User): Boolean = runCatching {
    val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)
    val sb = StringBuilder("ID,Date,Kind,From,To,Ref,Bank,Amount,Purpose,Remarks,BalanceAfter\n")
    txns.forEach { t ->
        val after = if (t.fromPhone == me.phone) t.fromAfter else t.toAfter
        val clean = { s: String -> "\"" + s.replace("\"", "\"\"") + "\"" }
        sb.append(
            listOf(
                clean(t.id),
                clean(fmt.format(Date(t.ts))),
                clean(t.kind),
                clean(t.fromName),
                clean(t.toName),
                clean(t.toRef),
                clean(t.bank),
                t.amount.toString(),
                clean(t.purpose),
                clean(t.remarks),
                after.toString(),
            ).joinToString(","),
        ).append('\n')
    }
    val cv = ContentValues().apply {
        put(MediaStore.Downloads.DISPLAY_NAME, "Statement_${me.phone}_${System.currentTimeMillis()}.csv")
        put(MediaStore.Downloads.MIME_TYPE, "text/csv")
        put(MediaStore.Downloads.RELATIVE_PATH, "Download/Wallet")
    }
    val uri = ctx.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv)!!
    ctx.contentResolver.openOutputStream(uri)!!.use { it.write(sb.toString().toByteArray()) }
}.isSuccess

fun copyPhoto(ctx: Context, uri: Uri, phone: String): String? = runCatching {
    val f = File(ctx.filesDir, "avatar_${phone}_${System.currentTimeMillis()}.jpg")
    ctx.contentResolver.openInputStream(uri)!!.use { i -> f.outputStream().use { o -> i.copyTo(o) } }
    f.absolutePath
}.getOrNull()

/** Decodes a QR code directly from a gallery image URI using MLKit. */
fun decodeQrFromUri(ctx: Context, uri: Uri, onRaw: (String) -> Unit, onError: (String) -> Unit) {
    runCatching {
        val image = InputImage.fromFilePath(ctx, uri)
        val opts = BarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .build()
        BarcodeScanning.getClient(opts).process(image)
            .addOnSuccessListener { list ->
                val raw = list.firstOrNull { !it.rawValue.isNullOrBlank() }?.rawValue
                if (raw != null) onRaw(raw) else onError("No QR code found in that image")
            }
            .addOnFailureListener { e ->
                onError(e.message ?: "Could not read image")
            }
    }.onFailure { e ->
        onError(e.message ?: "Could not open image")
    }
}

/** Everything found inside a scanned QR, plus an optional payable target and preset amount. */
data class Scanned(
    val fields: List<Pair<String, String>>,
    val target: Target?,
    val amount: Double = 0.0,
)

private fun prettify(key: String): String =
    key.replace(Regex("([a-z])([A-Z])"), "\$1 \$2").replaceFirstChar { it.uppercase() }

/**
 * Parses QR payloads scanned directly by the camera or picked from gallery:
 * 1. JSON payloads (`{"type":"wallet",...}`, `{"type":"bank",...}`, `{"type":"merchant",...}`)
 * 2. EMVCo / Fonepay TLV payloads (`000201...` used across Nepal merchants & banks)
 * 3. URL query strings (`?phone=...&name=...`) or direct 6-15 digit phone numbers
 */
fun parseQr(raw: String): Scanned {
    val trimmed = raw.trim()

    // 1. JSON format
    val obj = runCatching { Json.parseToJsonElement(trimmed).jsonObject }.getOrNull()
    if (obj != null) {
        val m = obj.mapValues { (it.value as? JsonPrimitive)?.contentOrNull ?: it.value.toString() }
        val fields = m.entries.map { prettify(it.key) to it.value }
        val type = (m["type"] ?: "").lowercase()
        val presetAmount = m["amount"]?.toDoubleOrNull() ?: 0.0
        val target = when {
            type == "merchant" || m.containsKey("merchantCode") ->
                Target(
                    kind = Kind.MERCHANT,
                    name = m["merchantName"] ?: m["name"] ?: "Merchant",
                    ref = m["merchantCode"] ?: m["code"] ?: "",
                    bank = m["bank"] ?: m["wallet"] ?: "",
                )
            type == "bank" || m.containsKey("account") || m.containsKey("accountNumber") ->
                Target(
                    kind = Kind.BANK,
                    name = m["name"] ?: m["accountName"] ?: "",
                    ref = m["account"] ?: m["accountNumber"] ?: "",
                    bank = m["bank"] ?: m["bankName"] ?: "",
                )
            m.containsKey("phone") ->
                Target(
                    kind = Kind.WALLET,
                    name = m["name"] ?: "",
                    ref = m["phone"] ?: "",
                    bank = m["wallet"] ?: "",
                )
            else -> null
        }
        return Scanned(fields, target, presetAmount)
    }

    // 2. EMVCo / Fonepay TLV format (starts with "000201")
    if (trimmed.startsWith("000201") && trimmed.length >= 12) {
        val tlv = parseEmvTlv(trimmed)
        if (tlv.isNotEmpty()) {
            val fields = mutableListOf<Pair<String, String>>()
            val merchantName = tlv["59"].orEmpty()
            val city = tlv["60"].orEmpty()
            val country = tlv["58"].orEmpty()
            val amt = tlv["54"]?.toDoubleOrNull() ?: 0.0

            // Extract sub-tags from Merchant Account Information (tags 26..51)
            var merchantCode = ""
            var scheme = ""
            for (tagNum in 26..51) {
                val rawSub = tlv[tagNum.toString().padStart(2, '0')] ?: continue
                val sub = parseEmvTlv(rawSub)
                if (sub.isNotEmpty()) {
                    scheme = sub["00"] ?: scheme
                    val codeVal = sub["01"] ?: sub["02"] ?: sub["03"]
                    if (!codeVal.isNullOrBlank() && merchantCode.isEmpty()) merchantCode = codeVal
                } else if (merchantCode.isEmpty()) {
                    merchantCode = rawSub
                }
            }
            val addtl = tlv["62"]?.let { parseEmvTlv(it) }.orEmpty()
            val billRef = addtl["01"] ?: addtl["05"] ?: addtl["07"] ?: ""

            if (merchantName.isNotEmpty()) fields += "Merchant Name" to merchantName
            if (merchantCode.isNotEmpty()) fields += "Merchant Code" to merchantCode
            if (scheme.isNotEmpty()) fields += "Network" to scheme
            if (amt > 0.0) fields += "Amount" to num(amt)
            if (city.isNotEmpty()) fields += "City" to city
            if (country.isNotEmpty()) fields += "Country" to country
            if (billRef.isNotEmpty()) fields += "Reference" to billRef
            if (fields.isEmpty()) fields += "Raw EMVCo QR" to trimmed

            val target = if (merchantName.isNotEmpty() || merchantCode.isNotEmpty()) {
                Target(
                    kind = Kind.MERCHANT,
                    name = merchantName.ifBlank { "Merchant" },
                    ref = merchantCode.ifBlank { billRef.ifBlank { "QR-MERCHANT" } },
                    bank = scheme,
                )
            } else null
            return Scanned(fields, target, amt)
        }
    }

    // 3. Query / deep-link parameters (`wallet://pay?phone=...&name=...`)
    if (trimmed.contains("=") && (trimmed.contains("&") || trimmed.contains("?"))) {
        val query = trimmed.substringAfter("?")
        val params = query.split("&").mapNotNull { part ->
            val idx = part.indexOf('=')
            if (idx <= 0) null
            else runCatching {
                URLDecoder.decode(part.substring(0, idx), "UTF-8") to
                    URLDecoder.decode(part.substring(idx + 1), "UTF-8")
            }.getOrNull()
        }.toMap()
        val phone = params["phone"] ?: params["mobile"] ?: params["pa"]
        if (!phone.isNullOrBlank()) {
            val fields = params.entries.map { prettify(it.key) to it.value }
            val name = params["name"] ?: params["pn"] ?: phone
            val amt = params["amount"]?.toDoubleOrNull() ?: params["am"]?.toDoubleOrNull() ?: 0.0
            return Scanned(fields, Target(Kind.WALLET, name, phone, params["wallet"] ?: ""), amt)
        }
    }

    // 4. Plain phone number QR
    val digits = trimmed.filter(Char::isDigit).let {
        if (it.startsWith("977") && it.length > 10) it.removePrefix("977") else it
    }
    if (Regex("\\d{6,15}").matches(digits) && trimmed.all { it.isDigit() || it == '+' || it == ' ' || it == '-' }) {
        return Scanned(
            fields = listOf("Mobile Number" to digits),
            target = Target(Kind.WALLET, name = digits, ref = digits),
        )
    }

    return Scanned(listOf("Data" to trimmed), null)
}

private fun parseEmvTlv(s: String): Map<String, String> {
    val out = linkedMapOf<String, String>()
    var i = 0
    while (i + 4 <= s.length) {
        val tag = s.substring(i, i + 2)
        val len = s.substring(i + 2, i + 4).toIntOrNull() ?: return emptyMap()
        val start = i + 4
        val end = start + len
        if (len < 0 || end > s.length) return emptyMap()
        out[tag] = s.substring(start, end)
        i = end
    }
    return if (i == s.length) out else emptyMap()
}
