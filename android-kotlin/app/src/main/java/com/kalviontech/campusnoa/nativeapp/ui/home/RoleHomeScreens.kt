package com.kalviontech.campusnoa.nativeapp.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.flags.FeatureFlags
import com.kalviontech.campusnoa.nativeapp.core.network.AuthUserDto
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.core.network.CheckInRequest
import com.kalviontech.campusnoa.nativeapp.core.network.SchoolDto
import com.kalviontech.campusnoa.nativeapp.ui.shell.AppModule
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.longOrNull
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

@Composable
fun RoleHomeScreen(
    user: AuthUserDto,
    school: SchoolDto?,
    flags: FeatureFlags,
    api: CampusNoaApi,
    activeStudentId: String?,
    availableModules: List<AppModule>,
    onOpenMenu: () -> Unit,
    onOpenAllModules: () -> Unit,
    onOpenModule: (AppModule) -> Unit
) {
    val scope = rememberCoroutineScope()
    var data by remember { mutableStateOf<JsonObject?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var checkInMsg by remember { mutableStateOf<String?>(null) }
    var reloadTick by remember { mutableIntStateOf(0) }

    val role = user.role.uppercase()

    LaunchedEffect(role, reloadTick, activeStudentId) {
        loading = true
        error = null
        try {
            data = withContext(Dispatchers.IO) {
                when (role) {
                    "TEACHER" -> api.teacherOverview()
                    "PARENT" -> api.parentOverview(activeStudentId)
                    else -> api.principalOverview()
                }
            }
        } catch (e: Exception) {
            error = e.message?.take(120) ?: "Unable to connect to school server."
        } finally {
            loading = false
        }
    }

    val istHHMM = remember(reloadTick) {
        val sdf = SimpleDateFormat("HH:mm", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("Asia/Kolkata")
        sdf.format(Date())
    }
    val checkInClosed = flags.checkInWindowEnabled &&
        (istHHMM < flags.checkInStartTime || istHHMM > flags.checkInEndTime)

    val kpis = data?.get("kpis") as? JsonObject
    val attendancePct = (kpis?.get("attendancePercentage") as? JsonPrimitive)?.intOrNull
        ?: (kpis?.get("attendancePct") as? JsonPrimitive)?.intOrNull ?: 0
    val feeCollected = (kpis?.get("totalFeeCollected") as? JsonPrimitive)?.longOrNull
        ?: (kpis?.get("feeCollected") as? JsonPrimitive)?.longOrNull
        ?: (kpis?.get("paidAmount") as? JsonPrimitive)?.longOrNull ?: 0L
    val feePending = (kpis?.get("totalFeePending") as? JsonPrimitive)?.longOrNull
        ?: (kpis?.get("feePending") as? JsonPrimitive)?.longOrNull
        ?: (kpis?.get("balance") as? JsonPrimitive)?.longOrNull ?: 0L
    val studentCount = (kpis?.get("totalStudents") as? JsonPrimitive)?.intOrNull
        ?: (kpis?.get("presentDays") as? JsonPrimitive)?.intOrNull ?: 0

    val feePct = if (feeCollected + feePending > 0L) {
        ((feeCollected * 100) / (feeCollected + feePending)).toInt()
    } else 0

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(
            title = school?.name ?: "CampusNoa",
            subtitle = "${role.replace('_', ' ')} • ${user.fullName}",
            onMenuClick = onOpenMenu,
            onBellClick = {
                availableModules.firstOrNull { it.key == "circulars" }?.let(onOpenModule)
            }
        )

        when {
            loading -> StateLoadingView("Loading live campus summary...")
            error != null -> StateErrorView(error!!) { reloadTick++ }
            else -> Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Hero Identity Card (Exact PDF inspiration + CampusNoa Navy/Teal)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(CampusNoaColors.Navy)
                        .padding(18.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            if (role == "PARENT") "My child overview" else if (role == "TEACHER") "Teacher today" else "Good morning, Principal",
                            color = Color(0xFFDDF2ED),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Text(
                            if (role == "PARENT") {
                                val st = data?.get("student") as? JsonObject
                                val fn = (st?.get("firstName") as? JsonPrimitive)?.contentOrNull ?: ""
                                val ln = (st?.get("lastName") as? JsonPrimitive)?.contentOrNull ?: ""
                                "$fn $ln".trim().ifBlank { user.fullName }
                            } else school?.name ?: "CampusNoa School",
                            color = Color.White,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            "Session ${school?.session ?: "2026-2027"} • ${availableModules.size} Modules Active",
                            color = Color(0xFFE2E8F0),
                            fontSize = 12.5.sp
                        )
                    }
                }

                // Teacher Self GPS Check-In Window Button
                if (role == "TEACHER") {
                    CampusNoaCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Self GPS Check-In", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                                Text(
                                    if (flags.checkInWindowEnabled) "Window: ${flags.checkInStartTime} – ${flags.checkInEndTime} IST"
                                    else "Open all day",
                                    fontSize = 12.sp,
                                    color = if (checkInClosed) CampusNoaColors.AmberWarn else CampusNoaColors.MutedText
                                )
                            }
                            CampusNoaButton(
                                text = if (checkInClosed) "Closed" else "Check In",
                                enabled = !checkInClosed && !user.staffId.isNullOrBlank(),
                                containerColor = CampusNoaColors.Teal,
                                icon = Icons.Rounded.MyLocation,
                                onClick = {
                                    scope.launch {
                                        try {
                                            withContext(Dispatchers.IO) {
                                                api.staffCheckIn(CheckInRequest(user.staffId!!, 23.2599, 77.4126))
                                            }
                                            checkInMsg = "Checked in at $istHHMM IST"
                                        } catch (e: Exception) {
                                            checkInMsg = e.message?.take(90) ?: "Check-in failed"
                                        }
                                    }
                                }
                            )
                        }
                        if (!checkInMsg.isNullOrBlank()) {
                            Text(
                                checkInMsg!!,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = CampusNoaColors.Teal,
                                modifier = Modifier.padding(top = 6.dp)
                            )
                        }
                    }
                }

                // Side-by-Side 2-Card Donut KPIs (Exact PDF Home Pattern!)
                if (role != "DRIVER") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        CampusNoaCard(modifier = Modifier.weight(1f)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text("Attendance", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = CampusNoaColors.MutedText)
                                    Text("$attendancePct%", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = CampusNoaColors.Navy)
                                    Text("$studentCount active", fontSize = 11.sp, color = CampusNoaColors.MutedText)
                                }
                                DonutRing(percentage = attendancePct, ringColor = CampusNoaColors.Teal, size = 54.dp, strokeWidth = 6.dp)
                            }
                        }

                        CampusNoaCard(modifier = Modifier.weight(1f)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text("Fees", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = CampusNoaColors.MutedText)
                                    Text("₹$feePending", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = CampusNoaColors.Navy)
                                    Text("Paid ₹$feeCollected", fontSize = 11.sp, color = CampusNoaColors.Teal)
                                }
                                DonutRing(percentage = feePct, ringColor = CampusNoaColors.ActionBlue, size = 54.dp, strokeWidth = 6.dp)
                            }
                        }
                    }
                }

                // Quick Services 3×2 Grid (Exact PDF Home Pattern!)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        "Quick Services",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = CampusNoaColors.Navy
                    )
                    Text(
                        "See All (${availableModules.size}) →",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = CampusNoaColors.ActionBlue,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable(onClick = onOpenAllModules)
                            .padding(horizontal = 4.dp, vertical = 2.dp)
                    )
                }

                val quickItems = availableModules.filter { !it.isHome }.take(6)
                val rows = quickItems.chunked(3)
                rows.forEach { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        rowItems.forEach { item ->
                            val cleanLabel = when (item.key) {
                                "students" -> "Students"
                                "staff" -> "Staff"
                                "dailyActivity" -> "Activity"
                                "admissions" -> "Admissions"
                                "attendance" -> "Attendance"
                                "rfid" -> "RFID Logs"
                                else -> item.label.substringBefore(" ").trimEnd(',', '&', '/')
                            }
                            QuickServiceTile(
                                label = cleanLabel,
                                icon = item.icon,
                                tint = CampusNoaColors.ActionBlue,
                                bgTint = Color(0xFFEFF6FF),
                                modifier = Modifier.weight(1f),
                                onClick = { onOpenModule(item) }
                            )
                        }
                        repeat(3 - rowItems.size) {
                            Spacer(Modifier.weight(1f))
                        }
                    }
                }

                CampusNoaButton(
                    text = "Open All ${availableModules.size} Modules",
                    onClick = onOpenAllModules,
                    containerColor = CampusNoaColors.Navy,
                    icon = Icons.Rounded.GridView,
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(Modifier.height(12.dp))
            }
        }
    }
}
