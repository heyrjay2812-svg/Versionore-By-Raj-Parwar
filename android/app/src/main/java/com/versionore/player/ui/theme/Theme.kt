package com.versionore.player.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object VersionoreColors {
    val AmoledBlack = Color(0xFF000000)
    val SurfaceObsidian = Color(0xFF0B0B12)
    val SurfaceElevated = Color(0xFF13131F)
    val GlassCard = Color(0xB80E0E18)
    val HairlineBorder = Color(0x22FFFFFF)
    val VioletAccent = Color(0xFF8B5CF6)
    val ElectricBlue = Color(0xFF38BDF8)
    val TextPrimary = Color(0xFFF4F4F5)
    val TextMuted = Color(0xFFA1A1AA)
    val SuccessGreen = Color(0xFF22C55E)
    val WarningAmber = Color(0xFFF59E0B)
    val DangerRed = Color(0xFFEF4444)
}

private val VersionoreDarkScheme = darkColorScheme(
    primary = VersionoreColors.VioletAccent,
    secondary = VersionoreColors.ElectricBlue,
    background = VersionoreColors.AmoledBlack,
    surface = VersionoreColors.SurfaceObsidian,
    surfaceVariant = VersionoreColors.SurfaceElevated,
    onPrimary = Color.White,
    onSecondary = Color.Black,
    onBackground = VersionoreColors.TextPrimary,
    onSurface = VersionoreColors.TextPrimary,
    onSurfaceVariant = VersionoreColors.TextMuted
)

private val VersionoreTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        letterSpacing = (-0.5).sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 20.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp
    )
)

val GlassCardShape = RoundedCornerShape(16.dp)
val GlassBorder = BorderStroke(1.dp, VersionoreColors.HairlineBorder)

@Composable
fun VersionoreTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = VersionoreDarkScheme,
        typography = VersionoreTypography,
        content = content
    )
}
