package com.kalviontech.campusnoa.nativeapp.ui.shared

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.ui.shell.AppModule
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull

@Composable
fun ModuleListScreen(
    module: AppModule,
    api: CampusNoaApi,
    activeStudentId: String?,
    onBack: () -> Unit
) {
    var loading by remember(module.key) { mutableStateOf(true) }
    var error by remember(module.key) { mutableStateOf<String?>(null) }
    var items by remember(module.key) { mutableStateOf<List<JsonObject>>(emptyList()) }
    var search by remember(module.key) { mutableStateOf("") }
    var selected by remember { mutableStateOf<JsonObject?>(null) }
    var reloadTick by remember { mutableIntStateOf(0) }

    LaunchedEffect(module.key, reloadTick, activeStudentId) {
        if (module.endpoint.isBlank()) {
            loading = false
            return@LaunchedEffect
        }
        loading = true
        error = null
        try {
            val url = if (!activeStudentId.isNullOrBlank() && module.endpoint.contains("parent-portal")) {
                "${module.endpoint}?studentId=$activeStudentId"
            } else {
                module.endpoint
            }
            val parsed = withContext(Dispatchers.IO) {
                val res = api.getDynamic(url)
                val arr = (res[module.listKey] as? JsonArray)
                    ?: res.values.firstOrNull { it is JsonArray } as? JsonArray
                arr?.mapNotNull { it as? JsonObject } ?: emptyList()
            }
            items = parsed
        } catch (e: Exception) {
            error = e.message?.take(140) ?: "Unable to load ${module.label}."
        } finally {
            loading = false
        }
    }

    val filtered = remember(items, search) {
        if (search.isBlank()) items
        else {
            val q = search.trim().lowercase()
            items.filter { it.toString().lowercase().contains(q) }
        }
    }

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(
            title = module.label,
            subtitle = module.subtitle,
            showBack = true,
            onBackClick = onBack
        )

        // Search Bar
        OutlinedTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = { Text("Search ${module.label.lowercase()}...") },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = {
                if (search.isNotBlank()) {
                    IconButton(onClick = { search = "" }) {
                        Icon(Icons.Rounded.Close, contentDescription = "Clear")
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        )

        when {
            loading -> StateLoadingView("Loading ${module.label}...")
            error != null -> StateErrorView(error!!) { reloadTick++ }
            filtered.isEmpty() -> StateEmptyView(
                "No records yet",
                "Entries added on the CampusNoa dashboard or app will appear here live."
            )
            else -> LazyColumn(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    Text(
                        "${filtered.size} records",
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = CampusNoaColors.MutedText,
                        modifier = Modifier.padding(start = 4.dp)
                    )
                }
                items(filtered) { row ->
                    val title = readText(row, module.titleField)
                        .ifBlank { readText(row, "title") }
                        .ifBlank { readText(row, "name") }
                        .ifBlank { "Record" }
                    val subtitle = readText(row, module.subtitleField)
                    val badge = readText(row, module.badgeField)

                    CampusNoaCard(onClick = { selected = row }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    title,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.5.sp,
                                    color = CampusNoaColors.Navy,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                                if (subtitle.isNotBlank()) {
                                    Text(
                                        subtitle,
                                        fontSize = 12.5.sp,
                                        color = CampusNoaColors.MutedText,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.padding(top = 2.dp)
                                    )
                                }
                            }
                            if (badge.isNotBlank()) {
                                StatusPill(badge)
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(16.dp)) }
            }
        }
    }

    if (selected != null) {
        AlertDialog(
            onDismissRequest = { selected = null },
            title = { Text("${module.label} Details", fontWeight = FontWeight.Bold) },
            text = {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val entries = selected!!.entries.filter { (k, v) ->
                        k != "schoolId" && k != "imageData" && v is JsonPrimitive && !v.contentOrNull.isNullOrBlank()
                    }
                    items(entries.toList()) { (k, v) ->
                        Column {
                            Text(
                                k.replace(Regex("([A-Z])"), " $1").uppercase(),
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = CampusNoaColors.MutedText
                            )
                            Text(
                                (v as JsonPrimitive).contentOrNull ?: "",
                                fontSize = 13.5.sp,
                                color = CampusNoaColors.Navy
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { selected = null }) {
                    Text("Close", fontWeight = FontWeight.SemiBold)
                }
            }
        )
    }
}

private fun readText(obj: JsonObject, key: String): String {
    if (key.isBlank()) return ""
    val el = obj[key] ?: return ""
    return when (el) {
        is JsonPrimitive -> el.contentOrNull ?: ""
        is JsonObject -> {
            val first = (el["firstName"] as? JsonPrimitive)?.contentOrNull.orEmpty()
            val last = (el["lastName"] as? JsonPrimitive)?.contentOrNull.orEmpty()
            "$first $last".trim().ifBlank { (el["name"] as? JsonPrimitive)?.contentOrNull.orEmpty() }
        }
        else -> ""
    }
}
