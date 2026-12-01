package com.versionore.player.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.versionore.player.ui.theme.VersionoreColors
import kotlinx.coroutines.delay

@Composable
fun VersionoreLogoMark(
    modifier: Modifier = Modifier,
    size: Dp = 64.dp
) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height

        val vPath = Path().apply {
            moveTo(w * 0.14f, h * 0.18f)
            lineTo(w * 0.50f, h * 0.86f)
            lineTo(w * 0.86f, h * 0.18f)
            lineTo(w * 0.72f, h * 0.18f)
            lineTo(w * 0.50f, h * 0.62f)
            lineTo(w * 0.28f, h * 0.18f)
            close()
        }
        drawPath(
            path = vPath,
            brush = Brush.linearGradient(
                colors = listOf(VersionoreColors.VioletAccent, VersionoreColors.ElectricBlue)
            )
        )

        val prismPath = Path().apply {
            moveTo(w * 0.41f, h * 0.24f)
            lineTo(w * 0.59f, h * 0.24f)
            lineTo(w * 0.50f, h * 0.44f)
            close()
        }
        drawPath(path = prismPath, color = Color.White.copy(alpha = 0.94f))
    }
}

@Composable
fun VersionoreSplashScreen(onFinished: () -> Unit) {
    val alpha = remember { Animatable(0f) }
    val scale = remember { Animatable(0.88f) }

    LaunchedEffect(Unit) {
        alpha.animateTo(1f, tween(550, easing = FastOutSlowInEasing))
        scale.animateTo(1f, tween(550, easing = FastOutSlowInEasing))
        delay(850)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier
                .alpha(alpha.value)
                .scale(scale.value)
        ) {
            VersionoreLogoMark(size = 88.dp)
            Spacer(modifier = Modifier.height(20.dp))
            Text(
                text = "VERSIONORE",
                color = VersionoreColors.TextPrimary,
                fontSize = 26.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 6.sp
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Developed By Raj Parwar",
                color = VersionoreColors.TextMuted,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                letterSpacing = 1.2.sp
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "EXPERIENCE EVERY FRAME.",
                color = VersionoreColors.ElectricBlue,
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
                letterSpacing = 2.4.sp
            )
        }
    }
}
