package com.kalviontech.campusnoa.nativeapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.flags.FeatureFlags
import com.kalviontech.campusnoa.nativeapp.core.network.AttendanceEntryReq
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.core.network.SaveAttendanceRequest
import com.kalviontech.campusnoa.nativeapp.data.local.OfflineCache
import com.kalviontech.campusnoa.nativeapp.data.local.PendingSyncAction
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import java.text.SimpleDateFormat
import java.util.*

@Composable
fun AttendanceScreen(
    role: String,
    api: CampusNoaApi,
    cache: OfflineCache,
    flags: FeatureFlags,
    activeStudentId: String?,
    onBack: () -> Unit
) {
    if (role.uppercase() == "TEACHER") {
        TeacherMarkAttendanceContent(api = api, cache = cache, onBack = onBack)
    } else {
        ParentAttendanceSummaryContent(
            api = api,
            cache = cache,
            flags = flags,
            activeStudentId = activeStudentId,
            onBack = onBack
        )
    }
}

@Composable
private fun TeacherMarkAttendanceContent(
    api: CampusNoaApi,
    cache: OfflineCache,
    onBack: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val today = remember {
        SimpleDateFormat("yyyy-MM-dd", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("Asia/Kolkata")
        }.format(Date())
    }
    var loading by remember { mutableStateOf(true) }
    var saving by remember { mutableStateOf(false) }
    var students by remember { mutableStateOf<List<JsonObject>>(emptyList()) }
    val statusMap = remember { mutableStateMapOf<String, String>() }
    var feedbackMsg by remember { mutableStateOf<String?>(null) }
    var offlineQueued by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        try {
            val res = withContext(Dispatchers.IO) {
                val live = api.teacherStudents()
                cache.putJson("teacher_students", live.toString())
                live
            }
            val list = (res["students"] as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
            students = list
            list.forEach { st ->
                val id = st["id"]?.jsonPrimitive?.contentOrNull ?: return@forEach
                statusMap[id] = "PRESENT"
            }
        } catch (e: Exception) {
            val cached = cache.getJson("teacher_students")
            if (cached != null) {
                val parsed = runCatching { Json.parseToJsonElement(cached).jsonObject }.getOrNull()
                val list = (parsed?.get("students") as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
                students = list
                list.forEach { st ->
                    val id = st["id"]?.jsonPrimitive?.contentOrNull ?: return@forEach
                    statusMap[id] = "PRESENT"
                }
                feedbackMsg = "Offline mode: loaded cached class roster."
            } else {
                error = e.message?.take(120) ?: "Unable to load students."
            }
        } finally {
            loading = false
        }
    }

    val presentCount = statusMap.values.count { it == "PRESENT" }
    val absentCount = statusMap.values.count { it == "ABSENT" }
    val leaveCount = statusMap.values.count { it == "LEAVE" }

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(title = "Mark Attendance", subtitle = "IST Date: $today", showBack = true, onBackClick = onBack)

        when {
            loading -> StateLoadingView("Loading class roster...")
            error != null -> StateErrorView(error!!) { onBack() }
            students.isEmpty() -> StateEmptyView("No assigned students", "Ask your school admin to assign your class roster.")
            else -> Column(modifier = Modifier.fillMaxSize()) {
                // Live Totals Strip
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SummaryChip("Present", presentCount.toString(), CampusNoaColors.Teal, CampusNoaColors.SuccessTint, Modifier.weight(1f))
                    SummaryChip("Absent", absentCount.toString(), CampusNoaColors.Danger, CampusNoaColors.DangerTint, Modifier.weight(1f))
                    SummaryChip("Leave", leaveCount.toString(), CampusNoaColors.AmberWarn, CampusNoaColors.AmberTint, Modifier.weight(1f))
                }

                if (!feedbackMsg.isNullOrBlank()) {
                    CampusNoaCard(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp),
                        containerColor = if (offlineQueued) CampusNoaColors.AmberTint else CampusNoaColors.SuccessTint,
                        borderColor = if (offlineQueued) Color(0xFFFCD34D) else CampusNoaColors.Teal.copy(alpha = 0.3f)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(
                                if (offlineQueued) Icons.Rounded.CloudOff else Icons.Rounded.CloudDone,
                                contentDescription = null,
                                tint = if (offlineQueued) CampusNoaColors.AmberWarn else CampusNoaColors.Teal,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                feedbackMsg!!,
                                fontSize = 12.5.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = if (offlineQueued) CampusNoaColors.AmberWarn else CampusNoaColors.Teal
                            )
                        }
                    }
                }

                LazyColumn(
                    modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(students) { st ->
                        val id = st["id"]?.jsonPrimitive?.contentOrNull ?: ""
                        val name = "${st["firstName"]?.jsonPrimitive?.contentOrNull.orEmpty()} ${st["lastName"]?.jsonPrimitive?.contentOrNull.orEmpty()}".trim()
                        val roll = st["scholarNo"]?.jsonPrimitive?.contentOrNull ?: ""
                        val cls = "${st["className"]?.jsonPrimitive?.contentOrNull.orEmpty()}-${st["section"]?.jsonPrimitive?.contentOrNull.orEmpty()}"
                        val current = statusMap[id] ?: "PRESENT"

                        CampusNoaCard(contentPadding = 12.dp) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(name, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                                    Text("Roll No. $roll • $cls", fontSize = 11.5.sp, color = CampusNoaColors.MutedText)
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    ToggleChip("P", current == "PRESENT", CampusNoaColors.Teal) { statusMap[id] = "PRESENT" }
                                    ToggleChip("A", current == "ABSENT", CampusNoaColors.Danger) { statusMap[id] = "ABSENT" }
                                    ToggleChip("L", current == "LEAVE", CampusNoaColors.AmberWarn) { statusMap[id] = "LEAVE" }
                                }
                            }
                        }
                    }
                }

                Box(modifier = Modifier.fillMaxWidth().background(Color.White).padding(14.dp)) {
                    CampusNoaButton(
                        text = "Save Attendance ($presentCount P • $absentCount A)",
                        loading = saving,
                        icon = Icons.Rounded.CheckCircle,
                        containerColor = CampusNoaColors.Teal,
                        modifier = Modifier.fillMaxWidth(),
                        onClick = {
                            val first = students.firstOrNull() ?: return@CampusNoaButton
                            val cls = first["className"]?.jsonPrimitive?.contentOrNull ?: "1st"
                            val sec = first["section"]?.jsonPrimitive?.contentOrNull ?: "A"
                            val req = SaveAttendanceRequest(
                                className = cls,
                                section = sec,
                                date = today,
                                entries = statusMap.map { AttendanceEntryReq(it.key, it.value) }
                            )
                            scope.launch {
                                saving = true
                                try {
                                    withContext(Dispatchers.IO) { api.saveAttendance(req) }
                                    offlineQueued = false
                                    feedbackMsg = "Saved live to CampusNoa server for $cls-$sec!"
                                } catch (_: Exception) {
                                    cache.enqueue(
                                        PendingSyncAction(
                                            id = UUID.randomUUID().toString(),
                                            type = "ATTENDANCE_BULK",
                                            payloadJson = Json.encodeToString(req)
                                        )
                                    )
                                    offlineQueued = true
                                    feedbackMsg = "Saved offline — queued to sync automatically when online."
                                } finally {
                                    saving = false
                                }
                            }
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun ParentAttendanceSummaryContent(
    api: CampusNoaApi,
    cache: OfflineCache,
    flags: FeatureFlags,
    activeStudentId: String?,
    onBack: () -> Unit
) {
    val showRfid = flags.isFeatureEnabled("attendance", "tab_att_rfid", true)
    val showDaily = flags.isFeatureEnabled("attendance", "tab_att_daily_activity", true)

    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var data by remember { mutableStateOf<JsonObject?>(null) }
    var tick by remember { mutableIntStateOf(0) }

    LaunchedEffect(activeStudentId, tick) {
        loading = true
        error = null
        try {
            val res = withContext(Dispatchers.IO) {
                val live = api.parentOverview(activeStudentId)
                cache.putJson("parent_att_${activeStudentId ?: "default"}", live.toString())
                live
            }
            data = res
        } catch (e: Exception) {
            val cached = cache.getJson("parent_att_${activeStudentId ?: "default"}")
            if (cached != null) {
                data = runCatching { Json.parseToJsonElement(cached).jsonObject }.getOrNull()
            } else {
                error = e.message?.take(120) ?: "Unable to load attendance."
            }
        } finally {
            loading = false
        }
    }

    val attendances = (data?.get("attendances") as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
    val rfidLogs = (data?.get("rfidLogs") as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
    val dailyLogs = (data?.get("dailyActivities") as? JsonArray)?.mapNotNull { it as? JsonObject } ?: emptyList()
    val kpis = data?.get("kpis") as? JsonObject
    val pct = kpis?.get("attendancePct")?.jsonPrimitive?.intOrNull ?: 0
    val present = attendances.count { it["status"]?.jsonPrimitive?.contentOrNull == "PRESENT" }
    val absent = attendances.count { it["status"]?.jsonPrimitive?.contentOrNull == "ABSENT" }
    val leave = attendances.count { it["status"]?.jsonPrimitive?.contentOrNull == "LEAVE" }

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(title = "Attendance & Logs", subtitle = "Synced with Template Studio", showBack = true, onBackClick = onBack)

        when {
            loading -> StateLoadingView("Loading attendance...")
            error != null -> StateErrorView(error!!) { tick++ }
            else -> LazyColumn(
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    CampusNoaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Attendance Overview", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = CampusNoaColors.Navy)
                                Text("Present: $present • Absent: $absent • Leave: $leave", fontSize = 12.5.sp, color = CampusNoaColors.MutedText)
                            }
                            DonutRing(percentage = pct, ringColor = CampusNoaColors.Teal, size = 66.dp)
                        }
                    }
                }

                item { Text("Daily Register", fontWeight = FontWeight.Bold, fontSize = 13.5.sp, color = CampusNoaColors.Navy) }
                items(attendances.take(20)) { a ->
                    val status = a["status"]?.jsonPrimitive?.contentOrNull ?: ""
                    val date = a["date"]?.jsonPrimitive?.contentOrNull ?: ""
                    CampusNoaCard(contentPadding = 12.dp) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(date, fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp, color = CampusNoaColors.Navy)
                            StatusPill(
                                text = status,
                                tint = when (status) {
                                    "PRESENT" -> CampusNoaColors.Teal
                                    "ABSENT" -> CampusNoaColors.Danger
                                    else -> CampusNoaColors.AmberWarn
                                },
                                bgTint = when (status) {
                                    "PRESENT" -> CampusNoaColors.SuccessTint
                                    "ABSENT" -> CampusNoaColors.DangerTint
                                    else -> CampusNoaColors.AmberTint
                                }
                            )
                        }
                    }
                }

                if (showRfid && rfidLogs.isNotEmpty()) {
                    item { Text("RFID Gate Logs", fontWeight = FontWeight.Bold, fontSize = 13.5.sp, color = CampusNoaColors.Navy) }
                    items(rfidLogs) { r ->
                        CampusNoaCard(contentPadding = 12.dp) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text(r["date"]?.jsonPrimitive?.contentOrNull ?: "", fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = CampusNoaColors.Navy)
                                    Text("In: ${r["inTime"]?.jsonPrimitive?.contentOrNull ?: "—"}  Out: ${r["outTime"]?.jsonPrimitive?.contentOrNull ?: "Pending"}", fontSize = 11.5.sp, color = CampusNoaColors.MutedText)
                                }
                                StatusPill(r["status"]?.jsonPrimitive?.contentOrNull ?: "LOGGED", CampusNoaColors.ActionBlue, Color(0xFFEFF6FF))
                            }
                        }
                    }
                }

                if (showDaily && dailyLogs.isNotEmpty()) {
                    item { Text("Daily Care Notes", fontWeight = FontWeight.Bold, fontSize = 13.5.sp, color = CampusNoaColors.Navy) }
                    items(dailyLogs) { d ->
                        CampusNoaCard(contentPadding = 12.dp) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(d["activityType"]?.jsonPrimitive?.contentOrNull ?: "", fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = CampusNoaColors.Navy)
                                    Text(d["remark"]?.jsonPrimitive?.contentOrNull ?: d["date"]?.jsonPrimitive?.contentOrNull ?: "", fontSize = 11.5.sp, color = CampusNoaColors.MutedText)
                                }
                                StatusPill(d["activityPoint"]?.jsonPrimitive?.contentOrNull ?: "OK")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryChip(label: String, value: String, color: Color, bg: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .padding(vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(value, fontWeight = FontWeight.Bold, fontSize = 18.sp, color = color)
        Text(label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = color)
    }
}

@Composable
private fun ToggleChip(label: String, selected: Boolean, activeColor: Color, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .size(38.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) activeColor else Color(0xFFF1F5F9))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(label, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = if (selected) Color.White else CampusNoaColors.MutedText)
    }
}
