package com.placeholder.wallet

import android.widget.Toast
import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import java.io.File
import java.util.Locale

fun num(v: Double): String = String.format(Locale.US, "%,.2f", v)
fun money(v: Double): String = "NPR " + num(v)

/** Every icon in the app goes through here. Drop your own drawable with the same file name to replace it. */
@Composable
fun AppIcon(@DrawableRes id: Int, modifier: Modifier = Modifier, size: Dp = 24.dp) {
    Icon(
        painter = painterResource(id),
        contentDescription = null,
        tint = Color.Unspecified,
        modifier = modifier.size(size),
    )
}

@Composable
fun TopBar(
    title: String,
    onBack: (() -> Unit)?,
    actions: @Composable RowScope.() -> Unit = {},
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Pal.Header)
            .padding(horizontal = 8.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) {
            IconButton(onClick = onBack) {
                AppIcon(R.drawable.ic_back, size = 22.dp)
            }
        }
        Text(
            text = title,
            color = Color.White,
            fontSize = 18.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier
                .weight(1f)
                .padding(start = if (onBack == null) 12.dp else 4.dp),
        )
        actions()
    }
}

@Composable
fun GreenButton(
    text: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 50.dp),
        shape = RoundedCornerShape(10.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = Pal.Green,
            contentColor = Color.White,
            disabledContainerColor = Pal.Card2,
            disabledContentColor = Pal.Muted,
        ),
    ) {
        Text(
            text = text.uppercase(),
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            letterSpacing = 0.6.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
fun GhostButton(
    text: String,
    modifier: Modifier = Modifier,
    containerColor: Color = Pal.Ghost,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 50.dp),
        shape = RoundedCornerShape(10.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = containerColor,
            contentColor = Color.White,
        ),
    ) {
        Text(
            text = text.uppercase(),
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            letterSpacing = 0.6.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
fun Panel(
    modifier: Modifier = Modifier,
    containerColor: Color = Pal.Card,
    onClick: (() -> Unit)? = null,
    contentPadding: Dp = 14.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    var m = modifier
        .fillMaxWidth()
        .clip(RoundedCornerShape(14.dp))
        .background(containerColor)
    if (onClick != null) m = m.clickable(onClick = onClick)
    Column(m.padding(contentPadding), content = content)
}

@Composable
fun Kv(k: String, v: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Text(k, color = Pal.Muted, fontSize = 13.sp, modifier = Modifier.weight(1f))
        Text(
            text = v.ifBlank { "-" },
            color = Pal.Ink,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.weight(1.25f),
        )
    }
}

/**
 * Reusable balance header card matching Send, Load, and Statement screenshots.
 * - Tapping the eye icon toggles `hideBalance` globally across all screens.
 * - Tapping the circular refresh icon (`ic_history`) refreshes balance & checks licence
 *   without ever logging the user out unless their licence has expired.
 */
@Composable
fun BalanceCard(
    vm: WalletViewModel,
    me: User,
    modifier: Modifier = Modifier,
    showHistoryIcon: Boolean = true,
) {
    val ctx = LocalContext.current
    val hide = vm.db.hideBalance
    Panel(modifier = modifier, containerColor = Pal.Card2) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AppIcon(R.drawable.ic_wallet, size = 24.dp)
            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 12.dp)
                    .clickable { vm.act { setHideBalance(!hide) } },
            ) {
                Text(
                    text = if (hide) "NPR XXXX.XX" else money(me.balance),
                    color = Color.White,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    style = TextStyle(fontFeatureSettings = "tnum"),
                    softWrap = false,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text("Balance", color = Pal.Muted, fontSize = 12.sp)
            }
            IconButton(
                onClick = { vm.act { setHideBalance(!hide) } },
                modifier = Modifier.size(34.dp),
            ) {
                AppIcon(if (hide) R.drawable.ic_eye_hidden else R.drawable.ic_eye_open, size = 20.dp)
            }
            if (showHistoryIcon) {
                Spacer(Modifier.width(2.dp))
                IconButton(
                    onClick = {
                        vm.refresh()
                        if (vm.me != null) {
                            Toast.makeText(ctx, "Balance refreshed", Toast.LENGTH_SHORT).show()
                        }
                    },
                    modifier = Modifier.size(34.dp),
                ) {
                    AppIcon(R.drawable.ic_history, size = 24.dp)
                }
            }
        }
    }
}

@Composable
fun NoticeBanner(text: String, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(Pal.NoticeBg)
            .padding(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AppIcon(R.drawable.ic_notice, size = 18.dp)
            Spacer(Modifier.width(8.dp))
            Text("Notice", color = Pal.NoticeInk, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
        }
        Spacer(Modifier.height(6.dp))
        Text(text, color = Pal.Ink, fontSize = 13.sp, lineHeight = 18.sp)
    }
}

@Composable
fun Avatar(user: User, size: Dp, modifier: Modifier = Modifier, showBorder: Boolean = true) {
    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(Pal.Card2)
            .then(if (showBorder) Modifier.border(2.dp, Pal.Green, CircleShape) else Modifier),
        contentAlignment = Alignment.Center,
    ) {
        val path = user.photoPath
        if (path != null && File(path).exists()) {
            AsyncImage(
                model = File(path),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        } else {
            Text(
                text = user.name.take(1).uppercase(),
                color = Pal.Ink,
                fontWeight = FontWeight.Bold,
                fontSize = (size.value * 0.36f).sp,
            )
        }
    }
}

@Composable
fun Field(
    label: String,
    value: String,
    onChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    keyboard: KeyboardType = KeyboardType.Text,
    trailingIcon: @Composable (() -> Unit)? = null,
    singleLine: Boolean = true,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        singleLine = singleLine,
        trailingIcon = trailingIcon,
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        shape = RoundedCornerShape(10.dp),
        modifier = modifier.fillMaxWidth(),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = Pal.Green,
            unfocusedBorderColor = Pal.Line,
            focusedContainerColor = Pal.Card2,
            unfocusedContainerColor = Pal.Card2,
            focusedTextColor = Pal.Ink,
            unfocusedTextColor = Pal.Ink,
            focusedLabelColor = Pal.Green,
            unfocusedLabelColor = Pal.Muted,
            cursorColor = Pal.Green,
        ),
    )
}

@Composable
fun PickerField(label: String, value: String, onClick: () -> Unit) {
    Column(Modifier.fillMaxWidth()) {
        Text(label, color = Pal.Muted, fontSize = 12.sp)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 6.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Pal.Card2)
                .clickable(onClick = onClick)
                .padding(horizontal = 14.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = value,
                color = if (value == "Select" || value.startsWith("Select ")) Pal.Muted else Pal.Ink,
                fontSize = 14.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            AppIcon(R.drawable.ic_chevron_down, size = 18.dp)
        }
    }
}
