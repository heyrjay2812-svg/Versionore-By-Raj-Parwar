package com.versionore.player.ui.tv

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.versionore.player.data.local.db.PlaybackHistoryEntity
import com.versionore.player.data.local.db.VideoItemEntity
import com.versionore.player.ui.components.VersionoreLogoMark
import com.versionore.player.ui.theme.VersionoreColors
import java.io.File

/**
 * Dedicated 10-foot Android TV / Google TV Compose interface.
 * Uses D-pad focus navigation, large high-contrast focus borders, horizontal poster rows,
 * and zero touch-only interactions.
 */
@Composable
fun TvHomeScreen(
    videos: List<VideoItemEntity>,
    history: List<PlaybackHistoryEntity>,
    onPlayVideo: (VideoItemEntity) -> Unit,
    onOpenSafFolder: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenMotionSettings: () -> Unit
) {
    val historyUris = remember(history) { history.map { it.videoUri }.toSet() }
    val continueWatching = remember(videos, history) {
        history.mapNotNull { h -> videos.find { it.uri == h.videoUri } }
    }
    val favorites = remember(videos) { videos.filter { it.isFavorite } }
    val spotlight = continueWatching.firstOrNull() ?: videos.firstOrNull()

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack)
            .padding(horizontal = 48.dp, vertical = 28.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp)
    ) {
        // 10-Foot TV Header
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    VersionoreLogoMark(size = 42.dp)
                    Spacer(modifier = Modifier.width(14.dp))
                    Column {
                        Text("VERSIONORE", fontSize = 22.sp, fontWeight = FontWeight.Bold, letterSpacing = 3.sp, color = Color.White)
                        Text("Developed By Raj Parwar", fontSize = 12.sp, color = VersionoreColors.TextMuted, letterSpacing = 0.8.sp)
                        Text("EXPERIENCE EVERY FRAME.", fontSize = 11.sp, color = VersionoreColors.ElectricBlue, letterSpacing = 1.6.sp)
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    TvFocusableButton("Add Folder", onOpenSafFolder)
                    TvFocusableButton("Motion AI", onOpenMotionSettings)
                    TvFocusableButton("Settings", onOpenSettings)
                }
            }
        }

        // Spotlight Banner
        if (spotlight != null) {
            item {
                var focused by remember { mutableStateOf(false) }
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = VersionoreColors.SurfaceObsidian,
                    border = BorderStroke(if (focused) 3.dp else 1.dp, if (focused) VersionoreColors.ElectricBlue else VersionoreColors.HairlineBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(230.dp)
                        .scale(if (focused) 1.015f else 1f)
                        .onFocusChanged { focused = it.isFocused }
                        .focusable()
                        .onKeyEvent { event ->
                            if (event.type == KeyEventType.KeyUp && (event.key == Key.Enter || event.key == Key.DirectionCenter)) {
                                onPlayVideo(spotlight)
                                true
                            } else false
                        }
                ) {
                    Box(modifier = Modifier.fillMaxSize().padding(28.dp)) {
                        Column(modifier = Modifier.align(Alignment.BottomStart)) {
                            Text("FEATURED PLAYBACK", fontSize = 11.sp, color = VersionoreColors.ElectricBlue, letterSpacing = 2.sp)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(spotlight.title, fontSize = 28.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Spacer(modifier = Modifier.height(6.dp))
                            Text("${spotlight.folderName} · Press OK / Enter to Play", color = VersionoreColors.TextMuted, fontSize = 14.sp)
                        }
                    }
                }
            }
        }

        if (continueWatching.isNotEmpty()) {
            item {
                TvPosterRow(title = "Continue Watching", items = continueWatching, onPlayVideo = onPlayVideo)
            }
        }

        if (favorites.isNotEmpty()) {
            item {
                TvPosterRow(title = "Favorites", items = favorites, onPlayVideo = onPlayVideo)
            }
        }

        item {
            TvPosterRow(
                title = if (videos.isEmpty()) "Library Empty — Add a Folder with Remote" else "All Cinema Library",
                items = videos,
                onPlayVideo = onPlayVideo
            )
        }
    }
}

@Composable
private fun TvPosterRow(
    title: String,
    items: List<VideoItemEntity>,
    onPlayVideo: (VideoItemEntity) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(title, fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = VersionoreColors.TextPrimary)
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            contentPadding = PaddingValues(vertical = 6.dp)
        ) {
            items(items, key = { it.uri }) { video ->
                var isFocused by remember { mutableStateOf(false) }
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = VersionoreColors.SurfaceObsidian,
                    modifier = Modifier
                        .width(260.dp)
                        .scale(if (isFocused) 1.06f else 1f)
                        .border(
                            width = if (isFocused) 3.dp else 1.dp,
                            color = if (isFocused) VersionoreColors.ElectricBlue else VersionoreColors.HairlineBorder,
                            shape = RoundedCornerShape(16.dp)
                        )
                        .onFocusChanged { isFocused = it.isFocused }
                        .focusable()
                        .onKeyEvent { event ->
                            if (event.type == KeyEventType.KeyUp && (event.key == Key.Enter || event.key == Key.DirectionCenter)) {
                                onPlayVideo(video)
                                true
                            } else false
                        }
                ) {
                    Column {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .aspectRatio(16f / 9f)
                                .background(Color(0xFF0E0E18))
                        ) {
                            if (!video.thumbnailPath.isNullOrBlank()) {
                                AsyncImage(
                                    model = File(video.thumbnailPath),
                                    contentDescription = video.title,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                        }
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(video.title, color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(video.folderName, color = VersionoreColors.TextMuted, fontSize = 12.sp, maxLines = 1)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TvFocusableButton(label: String, onClick: () -> Unit) {
    var focused by remember { mutableStateOf(false) }
    Button(
        onClick = onClick,
        colors = ButtonDefaults.buttonColors(
            containerColor = if (focused) VersionoreColors.VioletAccent else VersionoreColors.SurfaceElevated
        ),
        border = BorderStroke(if (focused) 2.dp else 1.dp, if (focused) VersionoreColors.ElectricBlue else VersionoreColors.HairlineBorder),
        modifier = Modifier
            .scale(if (focused) 1.05f else 1f)
            .onFocusChanged { focused = it.isFocused }
    ) {
        Text(label, color = Color.White, fontSize = 14.sp)
    }
}
