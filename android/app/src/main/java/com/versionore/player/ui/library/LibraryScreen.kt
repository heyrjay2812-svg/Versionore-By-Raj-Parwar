package com.versionore.player.ui.library

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CreateNewFolder
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.FolderOpen
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Sort
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.versionore.player.data.local.db.PlaybackHistoryEntity
import com.versionore.player.data.local.db.VideoItemEntity
import com.versionore.player.data.repository.LibrarySortOption
import com.versionore.player.ui.theme.GlassBorder
import com.versionore.player.ui.theme.GlassCardShape
import com.versionore.player.ui.theme.VersionoreColors
import java.io.File
import java.util.Locale

enum class LibraryFilter(val label: String) {
    ALL("All Videos"),
    CONTINUE("Continue Watching"),
    RECENT("Recently Played"),
    FAVORITES("Favorites"),
    FOLDERS("Folders")
}

@Composable
fun LibraryScreen(
    videos: List<VideoItemEntity>,
    history: List<PlaybackHistoryEntity>,
    onPlayVideo: (VideoItemEntity) -> Unit,
    onToggleFavorite: (VideoItemEntity) -> Unit,
    onPickSafFolder: () -> Unit,
    onPickSafFile: () -> Unit,
    onRescanMediaStore: () -> Unit,
    modifier: Modifier = Modifier
) {
    var searchQuery by remember { mutableStateOf("") }
    var activeFilter by remember { mutableStateOf(LibraryFilter.ALL) }
    var sortOption by remember { mutableStateOf(LibrarySortOption.DATE_DESC) }
    var selectedFolder by remember { mutableStateOf<String?>(null) }
    var showSortMenu by remember { mutableStateOf(false) }

    val historyMap = remember(history) { history.associateBy { it.videoUri } }

    val filteredVideos = remember(videos, history, searchQuery, activeFilter, sortOption, selectedFolder) {
        val base = when (activeFilter) {
            LibraryFilter.ALL -> videos
            LibraryFilter.CONTINUE -> videos.filter { v ->
                val h = historyMap[v.uri]
                h != null && h.lastPositionMs > 1_000L && h.lastPositionMs < (h.durationMs * 0.95).toLong()
            }
            LibraryFilter.RECENT -> {
                val orderedUris = history.map { it.videoUri }
                orderedUris.mapNotNull { uri -> videos.find { it.uri == uri } }
            }
            LibraryFilter.FAVORITES -> videos.filter { it.isFavorite }
            LibraryFilter.FOLDERS -> if (selectedFolder == null) videos else videos.filter { it.folderName == selectedFolder }
        }

        val searched = if (searchQuery.isBlank()) base else base.filter {
            it.title.contains(searchQuery, ignoreCase = true) ||
                it.folderName.contains(searchQuery, ignoreCase = true)
        }

        when (sortOption) {
            LibrarySortOption.NAME_ASC -> searched.sortedBy { it.title.lowercase() }
            LibrarySortOption.DATE_DESC -> searched.sortedByDescending { it.dateAddedSec }
            LibrarySortOption.SIZE_DESC -> searched.sortedByDescending { it.sizeBytes }
            LibrarySortOption.DURATION_DESC -> searched.sortedByDescending { it.durationMs }
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(VersionoreColors.AmoledBlack)
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        // Search & Action Header
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search library...", color = VersionoreColors.TextMuted) },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = VersionoreColors.TextMuted) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = VersionoreColors.VioletAccent,
                    unfocusedBorderColor = VersionoreColors.HairlineBorder,
                    focusedContainerColor = VersionoreColors.SurfaceObsidian,
                    unfocusedContainerColor = VersionoreColors.SurfaceObsidian,
                    focusedTextColor = VersionoreColors.TextPrimary,
                    unfocusedTextColor = VersionoreColors.TextPrimary
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.weight(1f)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Box {
                IconButton(onClick = { showSortMenu = true }) {
                    Icon(Icons.Rounded.Sort, contentDescription = "Sort", tint = VersionoreColors.TextPrimary)
                }
                DropdownMenu(
                    expanded = showSortMenu,
                    onDismissRequest = { showSortMenu = false },
                    containerColor = VersionoreColors.SurfaceElevated
                ) {
                    LibrarySortOption.entries.forEach { option ->
                        DropdownMenuItem(
                            text = { Text(option.label, color = VersionoreColors.TextPrimary) },
                            onClick = {
                                sortOption = option
                                showSortMenu = false
                            }
                        )
                    }
                }
            }
            IconButton(onClick = onPickSafFolder) {
                Icon(Icons.Rounded.CreateNewFolder, contentDescription = "Add Folder", tint = VersionoreColors.ElectricBlue)
            }
            IconButton(onClick = onPickSafFile) {
                Icon(Icons.Rounded.FolderOpen, contentDescription = "Open File", tint = VersionoreColors.VioletAccent)
            }
            IconButton(onClick = onRescanMediaStore) {
                Icon(Icons.Rounded.Refresh, contentDescription = "Rescan", tint = VersionoreColors.TextMuted)
            }
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Filter Chips
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(LibraryFilter.entries) { filter ->
                FilterChip(
                    selected = activeFilter == filter,
                    onClick = {
                        activeFilter = filter
                        if (filter != LibraryFilter.FOLDERS) selectedFolder = null
                    },
                    label = { Text(filter.label, fontSize = 12.sp) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = VersionoreColors.VioletAccent.copy(alpha = 0.25f),
                        selectedLabelColor = VersionoreColors.TextPrimary,
                        containerColor = VersionoreColors.SurfaceObsidian,
                        labelColor = VersionoreColors.TextMuted
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        enabled = true,
                        selected = activeFilter == filter,
                        borderColor = VersionoreColors.HairlineBorder,
                        selectedBorderColor = VersionoreColors.VioletAccent
                    )
                )
            }
        }

        if (activeFilter == LibraryFilter.FOLDERS) {
            val folders = remember(videos) { videos.groupBy { it.folderName }.keys.sorted() }
            Spacer(modifier = Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(folders) { folder ->
                    FilterChip(
                        selected = selectedFolder == folder,
                        onClick = { selectedFolder = if (selectedFolder == folder) null else folder },
                        label = { Text(folder, fontSize = 12.sp) }
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (filteredVideos.isEmpty()) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = Icons.Rounded.Movie,
                        contentDescription = null,
                        tint = VersionoreColors.TextMuted,
                        modifier = Modifier.size(48.dp)
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text("No videos found in this view", color = VersionoreColors.TextPrimary, fontWeight = FontWeight.SemiBold)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("Grant media access or pick a local folder via Storage Access Framework", color = VersionoreColors.TextMuted, fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(16.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = onPickSafFile,
                            colors = ButtonDefaults.buttonColors(containerColor = VersionoreColors.VioletAccent)
                        ) {
                            Text("Open Video File")
                        }
                        Button(
                            onClick = onPickSafFolder,
                            colors = ButtonDefaults.buttonColors(containerColor = VersionoreColors.SurfaceElevated)
                        ) {
                            Text("Add Folder")
                        }
                    }
                }
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Adaptive(minSize = 210.dp),
                contentPadding = PaddingValues(bottom = 84.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(filteredVideos, key = { it.uri }) { video ->
                    val progress = historyMap[video.uri]
                    VideoPosterCard(
                        video = video,
                        history = progress,
                        onClick = { onPlayVideo(video) },
                        onToggleFavorite = { onToggleFavorite(video) }
                    )
                }
            }
        }
    }
}

@Composable
private fun VideoPosterCard(
    video: VideoItemEntity,
    history: PlaybackHistoryEntity?,
    onClick: () -> Unit,
    onToggleFavorite: () -> Unit
) {
    Surface(
        shape = GlassCardShape,
        color = VersionoreColors.SurfaceObsidian,
        border = GlassBorder,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(16f / 9f)
                    .background(
                        Brush.linearGradient(
                            listOf(Color(0xFF10101D), Color(0xFF07070D))
                        )
                    )
            ) {
                if (!video.thumbnailPath.isNullOrBlank()) {
                    AsyncImage(
                        model = File(video.thumbnailPath),
                        contentDescription = video.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    Icon(
                        imageVector = Icons.Rounded.PlayArrow,
                        contentDescription = null,
                        tint = VersionoreColors.ElectricBlue.copy(alpha = 0.7f),
                        modifier = Modifier
                            .size(36.dp)
                            .align(Alignment.Center)
                    )
                }

                IconButton(
                    onClick = onToggleFavorite,
                    modifier = Modifier.align(Alignment.TopEnd)
                ) {
                    Icon(
                        imageVector = if (video.isFavorite) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                        contentDescription = "Favorite",
                        tint = if (video.isFavorite) VersionoreColors.VioletAccent else Color.White.copy(alpha = 0.8f)
                    )
                }

                Text(
                    text = formatDuration(video.durationMs),
                    color = Color.White,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(8.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(Color(0xB8000000))
                        .padding(horizontal = 6.dp, vertical = 2.dp)
                )

                if (history != null && history.durationMs > 0L) {
                    val ratio = (history.lastPositionMs.toFloat() / history.durationMs.toFloat()).coerceIn(0f, 1f)
                    LinearProgressIndicator(
                        progress = { ratio },
                        color = VersionoreColors.ElectricBlue,
                        trackColor = Color(0x44FFFFFF),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(3.dp)
                            .align(Alignment.BottomCenter)
                    )
                }
            }

            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = video.title,
                    color = VersionoreColors.TextPrimary,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(4.dp))
                val resText = if (video.width > 0 && video.height > 0) "${video.width}×${video.height}" else "Local"
                Text(
                    text = "${video.folderName} · $resText · ${formatSize(video.sizeBytes)}",
                    color = VersionoreColors.TextMuted,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

private fun formatDuration(ms: Long): String {
    if (ms <= 0L) return "00:00"
    val totalSec = ms / 1000L
    val h = totalSec / 3600L
    val m = (totalSec % 3600L) / 60L
    val s = totalSec % 60L
    return if (h > 0) String.format(Locale.US, "%d:%02d:%02d", h, m, s)
    else String.format(Locale.US, "%02d:%02d", m, s)
}

private fun formatSize(bytes: Long): String {
    if (bytes <= 0L) return "0 MB"
    val gb = bytes / (1024.0 * 1024.0 * 1024.0)
    return if (gb >= 1.0) String.format(Locale.US, "%.2f GB", gb)
    else String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0))
}
