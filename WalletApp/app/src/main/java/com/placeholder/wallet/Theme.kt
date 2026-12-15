package com.placeholder.wallet

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Color palette and typography sampled directly from the 30 labeled screenshots.
 *
 * Keeping all colors and type scales centralized here ensures visual consistency
 * across Home, Send, Load, QR, Statement, Profile, Menu, Help, and Admin screens.
 */
object Pal {
    val Bg = Color(0xFF060A0D)
    val Header = Color(0xFF141C24)
    val Card = Color(0xFF1B242B)
    val Card2 = Color(0xFF232A30)
    val Ghost = Color(0xFF424B52)
    val Ink = Color(0xFFE6ECEF)
    val Muted = Color(0xFF989DA2)
    val Green = Color(0xFF73D358)
    val BadgeGreenBg = Color(0xFF123015)
    val BadgeGreenInk = Color(0xFF73D358)
    val NoticeBg = Color(0xFF13314D)
    val NoticeInk = Color(0xFF5FA6E8)
    val Red = Color(0xFFD85C5C)
    val Line = Color(0xFF2B353D)
}

val WalletTypography = Typography(
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
    ),
    titleSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 21.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 18.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 11.sp,
        lineHeight = 15.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 14.sp,
        letterSpacing = 0.5.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 13.sp,
    ),
)

@Composable
fun WalletTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Pal.Green,
            onPrimary = Color.White,
            background = Pal.Bg,
            onBackground = Pal.Ink,
            surface = Pal.Card,
            onSurface = Pal.Ink,
        ),
        typography = WalletTypography,
        content = content,
    )
}
