package com.kalviontech.campusnoa.nativeapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DirectionsBus
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.core.network.DriverBoardingRequest
import com.kalviontech.campusnoa.nativeapp.core.network.DriverTripRequest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.*

@Composable
fun DriverTripScreen(
    api: CampusNoaApi,
    onOpenMenu: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var route by remember { mutableStateOf<JsonObject?>(null) }
    var isOnline by remember { mutableStateOf(false) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var tick by remember { mutableIntStateOf(0) }

    LaunchedEffect(tick) {
        loading = true
        error = null
        try {
            val res = withContext(Dispatchers.IO) { api.driverRoute() }
            val r = res["route"] as? JsonObject
            route = r
            isOnline = r?.get("isOnline")?.jsonPrimitive?.booleanOrNull ?: false
        } catch (e: Exception) {
            error = e.message?.take(120) ?: "No route assigned."
        } finally {
            loading = false
        }
    }

    val students = (route?.get("students") as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(
            title = route?.get("routeNumber")?.jsonPrimitive?.contentOrNull ?: "Driver Console",
            subtitle = route?.get("routeName")?.jsonPrimitive?.contentOrNull ?: "Live Bus Trip",
            onMenuClick = onOpenMenu
        )

        when {
            loading -> StateLoadingView("Loading assigned bus route...")
            error != null -> StateErrorView(error!!) { tick++ }
            else -> LazyColumn(
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    CampusNoaCard {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("Bus ${route?.get("busNumber")?.jsonPrimitive?.contentOrNull ?: ""}", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = CampusNoaColors.Navy)
                            StatusPill(
                                if (isOnline) "TRIP LIVE" else "STOPPED",
                                if (isOnline) CampusNoaColors.Teal else CampusNoaColors.MutedText,
                                if (isOnline) CampusNoaColors.SuccessTint else CampusNoaColors.PageBg
                            )
                        }
                        Spacer(Modifier.height(12.dp))
                        CampusNoaButton(
                            text = if (isOnline) "End Trip" else "Start Live Trip",
                            icon = if (isOnline) Icons.Rounded.Stop else Icons.Rounded.PlayArrow,
                            containerColor = if (isOnline) CampusNoaColors.Danger else CampusNoaColors.Teal,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = {
                                scope.launch {
                                    val next = !isOnline
                                    runCatching {
                                        withContext(Dispatchers.IO) { api.driverTripStatus(DriverTripRequest(next)) }
                                    }.onSuccess {
                                        isOnline = next
                                        statusMsg = if (next) "Trip started — visible to parents!" else "Trip ended."
                                    }
                                }
                            }
                        )
                        if (!statusMsg.isNullOrBlank()) {
                            Text(statusMsg!!, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = CampusNoaColors.Teal, modifier = Modifier.padding(top = 8.dp))
                        }
                    }
                }

                item {
                    Text("Students on Route (${students.size})", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                }

                items(students) { st ->
                    val id = st["id"]?.jsonPrimitive?.contentOrNull ?: ""
                    val name = "${st["firstName"]?.jsonPrimitive?.contentOrNull.orEmpty()} ${st["lastName"]?.jsonPrimitive?.contentOrNull.orEmpty()}".trim()
                    val stop = st["busStopName"]?.jsonPrimitive?.contentOrNull ?: "Assigned Stop"
                    CampusNoaCard(contentPadding = 12.dp) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                                Text(stop, fontSize = 12.sp, color = CampusNoaColors.MutedText)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                CampusNoaButton("Board", containerColor = CampusNoaColors.Teal, onClick = {
                                    scope.launch {
                                        runCatching {
                                            withContext(Dispatchers.IO) {
                                                api.driverBoarding(DriverBoardingRequest(id, "PICKUP", "BOARDED", stop))
                                            }
                                        }.onSuccess { statusMsg = "$name marked BOARDED" }
                                    }
                                })
                                CampusNoaButton("Drop", containerColor = CampusNoaColors.ActionBlue, onClick = {
                                    scope.launch {
                                        runCatching {
                                            withContext(Dispatchers.IO) {
                                                api.driverBoarding(DriverBoardingRequest(id, "DROP", "DROPPED", stop))
                                            }
                                        }.onSuccess { statusMsg = "$name marked DROPPED" }
                                    }
                                })
                            }
                        }
                    }
                }
            }
        }
    }
}
