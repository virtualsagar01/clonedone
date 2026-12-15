package com.placeholder.wallet

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.util.concurrent.Executors

/**
 * Custom QR Scanner + My QR / Favorite QR bottom sheet matching `scanqrfunctional.jpg` and `qrshowown.jpg`.
 * - Direct live scanning via CameraX + MLKit (JSON wallet/bank/merchant QRs, EMVCo/Fonepay TLV, or phone QRs).
 * - Gallery QR picker, Torch toggle, 1X / 2 / 3 zoom controls, Download QR PNG, and Share QR.
 */
@Composable
fun ScanQrScreen(vm: WalletViewModel, me: User, initialTab: Int, nav: Nav) {
    val ctx = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val appName = stringResource(R.string.app_name)

    var hasCameraPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED,
        )
    }
    val permLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        hasCameraPerm = granted
    }
    LaunchedEffect(Unit) {
        if (!hasCameraPerm) permLauncher.launch(Manifest.permission.CAMERA)
    }

    var flashOn by remember { mutableStateOf(false) }
    var zoomLevel by remember { mutableIntStateOf(1) } // 1, 2, 3
    var sheetExpanded by remember { mutableStateOf(initialTab >= 0) }
    var activeTab by remember { mutableIntStateOf(if (initialTab >= 0) initialTab else 0) }
    var scannedOnce by remember { mutableStateOf(false) }
    var boundCamera by remember { mutableStateOf<Camera?>(null) }

    val galleryLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            decodeQrFromUri(
                ctx = ctx,
                uri = uri,
                onRaw = { raw -> nav.replaceTop(Route.ScanResult(raw)) },
                onError = { msg -> Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show() },
            )
        }
    }

    LaunchedEffect(flashOn, boundCamera) {
        boundCamera?.cameraControl?.enableTorch(flashOn)
    }
    LaunchedEffect(zoomLevel, boundCamera) {
        val cam = boundCamera ?: return@LaunchedEffect
        val maxZoom = cam.cameraInfo.zoomState.value?.maxZoomRatio ?: 3f
        val targetZoom = zoomLevel.toFloat().coerceAtMost(maxZoom)
        cam.cameraControl.setZoomRatio(targetZoom)
    }

    // Animated red laser scan line inside the viewfinder
    val laserProgress by rememberInfiniteTransition(label = "laser").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1900, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "laserY",
    )

    val payload = remember(me.phone, me.name, appName) {
        buildJsonObject {
            put("type", "wallet")
            put("name", me.name)
            put("phone", me.phone)
            put("wallet", appName)
        }.toString()
    }
    val myQrBmp = remember(payload) { qrBitmap(payload) }

    Box(Modifier.fillMaxSize().background(Color(0xFF0A080C))) {
        // Live CameraX preview when permission granted and sheet is collapsed
        if (hasCameraPerm && !sheetExpanded) {
            val analysisExecutor = remember { Executors.newSingleThreadExecutor() }
            val cameraProviderFuture = remember { ProcessCameraProvider.getInstance(ctx) }
            val mainExecutor = remember { ContextCompat.getMainExecutor(ctx) }

            DisposableEffect(Unit) {
                onDispose {
                    runCatching { cameraProviderFuture.get().unbindAll() }
                    analysisExecutor.shutdown()
                }
            }

            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { viewCtx ->
                    val previewView = PreviewView(viewCtx)
                    cameraProviderFuture.addListener({
                        val provider = cameraProviderFuture.get()
                        val preview = Preview.Builder().build().also {
                            it.surfaceProvider = previewView.surfaceProvider
                        }
                        val scanner = BarcodeScanning.getClient(
                            BarcodeScannerOptions.Builder()
                                .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
                                .build(),
                        )
                        val analysis = ImageAnalysis.Builder()
                            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                            .build()
                        analysis.setAnalyzer(analysisExecutor) { imageProxy ->
                            val mediaImage = imageProxy.image
                            if (mediaImage != null && !scannedOnce) {
                                val input = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
                                scanner.process(input)
                                    .addOnSuccessListener(mainExecutor) { barcodes ->
                                        val raw = barcodes.firstOrNull { !it.rawValue.isNullOrBlank() }?.rawValue
                                        if (raw != null && !scannedOnce) {
                                            scannedOnce = true
                                            nav.replaceTop(Route.ScanResult(raw))
                                        }
                                    }
                                    .addOnCompleteListener { imageProxy.close() }
                            } else {
                                imageProxy.close()
                            }
                        }
                        runCatching {
                            provider.unbindAll()
                            boundCamera = provider.bindToLifecycle(
                                lifecycleOwner,
                                CameraSelector.DEFAULT_BACK_CAMERA,
                                preview,
                                analysis,
                            )
                        }
                    }, mainExecutor)
                    previewView
                },
            )
        } else if (!hasCameraPerm && !sheetExpanded) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(24.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = "Camera permission is needed to scan QR codes directly",
                    color = Pal.Ink,
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(12.dp))
                GhostButton("Allow Camera", modifier = Modifier.widthIn(max = 260.dp)) {
                    permLauncher.launch(Manifest.permission.CAMERA)
                }
            }
        }

        Column(Modifier.fillMaxSize()) {
            // Top bar matching scanqrfunctional.jpg & qrshowown.jpg
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                IconButton(onClick = { flashOn = !flashOn }, modifier = Modifier.size(36.dp)) {
                    AppIcon(if (flashOn) R.drawable.ic_flash_on else R.drawable.ic_flash_off, size = 24.dp)
                }
                Text(
                    text = "Scan QR Code to Pay",
                    color = Color.White,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Medium,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f),
                )
                Box(
                    modifier = Modifier
                        .size(32.dp)
                        .clip(CircleShape)
                        .background(Color.White)
                        .clickable { nav.pop() },
                    contentAlignment = Alignment.Center,
                ) {
                    AppIcon(R.drawable.ic_close, size = 18.dp)
                }
            }

            if (!sheetExpanded) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceBetween,
                ) {
                    Spacer(Modifier.height(8.dp))

                    // Outlined "ADD QR CODE FROM GALLERY" button
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .border(1.dp, Color.White.copy(alpha = 0.7f), RoundedCornerShape(10.dp))
                            .background(Color.Black.copy(alpha = 0.45f))
                            .clickable { galleryLauncher.launch("image/*") }
                            .padding(horizontal = 16.dp, vertical = 11.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        AppIcon(R.drawable.ic_gallery, size = 20.dp)
                        Spacer(Modifier.width(10.dp))
                        Text(
                            text = "ADD QR CODE FROM GALLERY",
                            color = Color.White,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }

                    // Green viewfinder box + animated red horizontal scan line
                    Box(
                        modifier = Modifier
                            .size(236.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .border(2.5.dp, Pal.Green, RoundedCornerShape(18.dp)),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp)
                                .padding(top = (22 + 190 * laserProgress).dp)
                                .height(2.dp)
                                .background(Pal.Red),
                        )
                    }

                    // 1X / 2 / 3 zoom selector matching scanqrfunctional.jpg
                    Row(
                        modifier = Modifier
                            .padding(bottom = 20.dp)
                            .clip(RoundedCornerShape(24.dp))
                            .background(Color(0xFF1F272E).copy(alpha = 0.9f))
                            .padding(horizontal = 8.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        listOf(1 to "1X", 2 to "2", 3 to "3").forEach { (lvl, label) ->
                            val selected = zoomLevel == lvl
                            Box(
                                modifier = Modifier
                                    .size(34.dp)
                                    .clip(CircleShape)
                                    .background(if (selected) Pal.Green else Color.Transparent)
                                    .clickable { zoomLevel = lvl },
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) Color.White else Color.White,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }
            }

            // Expandable bottom sheet matching scanqrfunctional.jpg (collapsed) & qrshowown.jpg (expanded)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .then(if (sheetExpanded) Modifier.weight(1f) else Modifier)
                    .clip(RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp))
                    .background(Pal.Card),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    listOf("My QR", "Favorite QR").forEachIndexed { idx, label ->
                        val selected = activeTab == idx
                        Column(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .clickable {
                                    activeTab = idx
                                    sheetExpanded = true
                                }
                                .padding(horizontal = 14.dp, vertical = 6.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(
                                text = label,
                                color = if (selected) Pal.Green else Color.White,
                                fontSize = 14.sp,
                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                            )
                            Spacer(Modifier.height(4.dp))
                            Box(
                                Modifier
                                    .width(44.dp)
                                    .height(2.dp)
                                    .background(if (selected) Pal.Green else Color.Transparent),
                            )
                        }
                    }
                    Spacer(Modifier.weight(1f))
                    Box(
                        modifier = Modifier
                            .size(32.dp)
                            .clip(CircleShape)
                            .background(Pal.Green)
                            .clickable { sheetExpanded = !sheetExpanded },
                        contentAlignment = Alignment.Center,
                    ) {
                        AppIcon(
                            R.drawable.ic_chevron_down,
                            size = 16.dp,
                            modifier = Modifier.rotate(if (sheetExpanded) 0f else 180f),
                        )
                    }
                }

                if (sheetExpanded) {
                    HorizontalDivider(color = Pal.Line)
                    if (activeTab == 0) {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                                .padding(horizontal = 20.dp, vertical = 16.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(Color.White)
                                    .padding(16.dp),
                            ) {
                                Image(
                                    bitmap = myQrBmp.asImageBitmap(),
                                    contentDescription = "My QR code",
                                    modifier = Modifier.size(230.dp),
                                )
                            }
                            Spacer(Modifier.height(14.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                AppIcon(R.drawable.ic_logo, size = 24.dp)
                                Spacer(Modifier.width(8.dp))
                                Text(appName, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(
                                text = me.name,
                                color = Color.White,
                                fontSize = 17.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(me.phone, color = Pal.Ink, fontSize = 14.sp)
                            Spacer(Modifier.height(12.dp))
                            Text(
                                text = "Show this QR code to receive money",
                                color = Pal.Muted,
                                fontSize = 13.sp,
                            )

                            Spacer(Modifier.weight(1f, fill = true))
                            Spacer(Modifier.height(16.dp))
                            HorizontalDivider(color = Pal.Line)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(8.dp))
                                        .clickable {
                                            val ok = saveBitmap(ctx, myQrBmp, "qr_${me.phone}")
                                            Toast.makeText(
                                                ctx,
                                                if (ok) "QR saved to gallery" else "Could not save QR",
                                                Toast.LENGTH_SHORT,
                                            ).show()
                                        }
                                        .padding(vertical = 10.dp),
                                    horizontalArrangement = Arrangement.Center,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    AppIcon(R.drawable.ic_download, size = 20.dp)
                                    Spacer(Modifier.width(8.dp))
                                    Text("DOWNLOAD QR", color = Pal.Green, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                }
                                Box(Modifier.width(1.dp).height(24.dp).background(Pal.Line))
                                Row(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(8.dp))
                                        .clickable {
                                            val i = Intent(Intent.ACTION_SEND).apply {
                                                type = "text/plain"
                                                putExtra(Intent.EXTRA_TEXT, "Pay ${me.name} (${me.phone}) on $appName")
                                            }
                                            ctx.startActivity(Intent.createChooser(i, null))
                                        }
                                        .padding(vertical = 10.dp),
                                    horizontalArrangement = Arrangement.Center,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    AppIcon(R.drawable.ic_share, size = 20.dp)
                                    Spacer(Modifier.width(8.dp))
                                    Text("SHARE", color = Pal.Green, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    } else {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                                .padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            if (vm.db.favoriteQrs.isEmpty()) {
                                Text(
                                    text = "No favorite QR codes saved yet. Scan any QR and tap Save to Favorites.",
                                    color = Pal.Muted,
                                    fontSize = 13.sp,
                                )
                            } else {
                                vm.db.favoriteQrs.forEach { fav ->
                                    Panel(
                                        containerColor = Pal.Card2,
                                        onClick = { nav.replaceTop(Route.ScanResult(fav.raw)) },
                                    ) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Column(Modifier.weight(1f)) {
                                                Text(fav.label, color = Color.White, fontWeight = FontWeight.SemiBold)
                                                Text(
                                                    text = fav.raw,
                                                    color = Pal.Muted,
                                                    fontSize = 11.sp,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                            }
                                            TextButton(onClick = { vm.act { removeFavoriteQr(fav.id) } }) {
                                                Text("Remove", color = Pal.Red, fontSize = 12.sp)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Shows every field found in the scanned QR, then lets the user pay if the QR has a payable target. */
@Composable
fun ScanResultScreen(vm: WalletViewModel, raw: String, nav: Nav) {
    val ctx = LocalContext.current
    val s = remember(raw) { parseQr(raw) }
    val target = s.target

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Pal.Bg)
            .verticalScroll(rememberScrollState()),
    ) {
        TopBar("Scan Result", { nav.pop() })
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Panel {
                Text(
                    text = "${s.fields.size} field${if (s.fields.size == 1) "" else "s"} found in this QR",
                    color = Pal.Green,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Spacer(Modifier.height(6.dp))
                s.fields.forEachIndexed { idx, (k, v) ->
                    Kv(k, v)
                    if (idx < s.fields.lastIndex) HorizontalDivider(color = Pal.Line)
                }
            }

            if (target != null) {
                GreenButton("Proceed to Pay") {
                    nav.replaceTop(Route.SendAmount(target, s.amount))
                }
                GhostButton("Save to Favorite QR") {
                    vm.act { saveFavoriteQr(target.name.ifBlank { target.ref }, raw) }
                    Toast.makeText(ctx, "Saved to Favorite QR", Toast.LENGTH_SHORT).show()
                }
            } else {
                Text("This QR has no payable details.", color = Pal.Red, fontSize = 14.sp)
            }
            GhostButton("Scan Again") {
                nav.replaceTop(Route.ScanQr())
            }
        }
    }
}
