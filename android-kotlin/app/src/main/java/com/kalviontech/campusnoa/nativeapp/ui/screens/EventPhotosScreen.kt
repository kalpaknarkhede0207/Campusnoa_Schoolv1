package com.kalviontech.campusnoa.nativeapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive

@Composable
fun EventPhotosScreen(
    api: CampusNoaApi,
    activeStudentId: String?,
    onBack: () -> Unit
) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var photos by remember { mutableStateOf<List<JsonObject>>(emptyList()) }
    var tick by remember { mutableIntStateOf(0) }

    LaunchedEffect(activeStudentId, tick) {
        loading = true
        error = null
        try {
            photos = withContext(Dispatchers.IO) {
                val res = api.parentPhotos(activeStudentId)
                (res["photos"] as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
            }
        } catch (e: Exception) {
            error = e.message?.take(120) ?: "Unable to load photos."
        } finally {
            loading = false
        }
    }

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(title = "Private Event Photos", subtitle = "Only photos tagged to your child", showBack = true, onBackClick = onBack)

        when {
            loading -> StateLoadingView("Loading private photos...")
            error != null -> StateErrorView(error!!) { tick++ }
            photos.isEmpty() -> StateEmptyView("No photos yet", "When teachers tag your child in school event photos, they will appear privately here.")
            else -> LazyColumn(
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(photos) { p ->
                    val title = p["eventTitle"]?.jsonPrimitive?.contentOrNull ?: "School Event"
                    val date = p["eventDate"]?.jsonPrimitive?.contentOrNull ?: ""
                    val caption = p["caption"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    val imageUrl = p["imageData"]?.jsonPrimitive?.contentOrNull.orEmpty()

                    CampusNoaCard {
                        if (imageUrl.isNotBlank()) {
                            AsyncImage(
                                model = imageUrl,
                                contentDescription = title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(210.dp)
                                    .clip(RoundedCornerShape(10.dp))
                            )
                            Spacer(Modifier.height(10.dp))
                        }
                        Text(title, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = CampusNoaColors.Navy)
                        Text(date, fontSize = 11.5.sp, color = CampusNoaColors.Teal, fontWeight = FontWeight.SemiBold)
                        if (caption.isNotBlank()) {
                            Text(caption, fontSize = 13.sp, color = CampusNoaColors.MutedText, modifier = Modifier.padding(top = 4.dp))
                        }
                    }
                }
            }
        }
    }
}
