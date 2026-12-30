package com.kalviontech.campusnoa.nativeapp.core.design

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object CampusNoaColors {
    val Navy = Color(0xFF0B2545)
    val NavyLight = Color(0xFF143866)
    val Teal = Color(0xFF00735F)
    val ActionBlue = Color(0xFF0A66C2)
    val AmberWarn = Color(0xFF9A4B00)
    val AmberTint = Color(0xFFFFF7ED)
    val MutedText = Color(0xFF52627A)
    val PageBg = Color(0xFFF2F6F9)
    val SuccessTint = Color(0xFFDDF2ED)
    val Danger = Color(0xFFDC2626)
    val DangerTint = Color(0xFFFEF2F2)
    val CardBorder = Color(0xFFE2E8F0)
    val White = Color(0xFFFFFFFF)
}

object CampusNoaDimens {
    val CardRadius = 14.dp
    val ButtonRadius = 10.dp
    val MinTouchTarget = 48.dp
}

private val LightColorScheme = lightColorScheme(
    primary = CampusNoaColors.Navy,
    onPrimary = Color.White,
    secondary = CampusNoaColors.Teal,
    onSecondary = Color.White,
    tertiary = CampusNoaColors.ActionBlue,
    background = CampusNoaColors.PageBg,
    onBackground = CampusNoaColors.Navy,
    surface = CampusNoaColors.White,
    onSurface = CampusNoaColors.Navy,
    surfaceVariant = Color(0xFFE8EEF4),
    onSurfaceVariant = CampusNoaColors.MutedText,
    error = CampusNoaColors.Danger,
    outline = CampusNoaColors.CardBorder,
)

private val AppTypography = Typography(
    headlineLarge = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold, fontSize = 26.sp),
    headlineMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold, fontSize = 21.sp),
    titleLarge = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Bold, fontSize = 18.sp),
    titleMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.SemiBold, fontSize = 15.sp),
    bodyLarge = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Normal, fontSize = 15.sp),
    bodyMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.Normal, fontSize = 13.5.sp),
    labelMedium = TextStyle(fontFamily = FontFamily.SansSerif, fontWeight = FontWeight.SemiBold, fontSize = 11.5.sp),
)

private val AppShapes = Shapes(
    small = RoundedCornerShape(CampusNoaDimens.ButtonRadius),
    medium = RoundedCornerShape(CampusNoaDimens.CardRadius),
    large = RoundedCornerShape(18.dp),
)

@Composable
fun CampusNoaTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColorScheme,
        typography = AppTypography,
        shapes = AppShapes,
        content = content
    )
}
