package com.kalviontech.campusnoa.nativeapp

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.ui.auth.LoginScreen
import com.kalviontech.campusnoa.nativeapp.ui.auth.SessionViewModel
import com.kalviontech.campusnoa.nativeapp.ui.home.RoleHomeScreen
import com.kalviontech.campusnoa.nativeapp.ui.screens.AttendanceScreen
import com.kalviontech.campusnoa.nativeapp.ui.screens.DriverTripScreen
import com.kalviontech.campusnoa.nativeapp.ui.screens.EventPhotosScreen
import com.kalviontech.campusnoa.nativeapp.ui.screens.FeesUpiScreen
import com.kalviontech.campusnoa.nativeapp.ui.shared.ModuleListScreen
import com.kalviontech.campusnoa.nativeapp.core.network.SaveAttendanceRequest
import com.kalviontech.campusnoa.nativeapp.ui.shell.AppModule
import com.kalviontech.campusnoa.nativeapp.ui.shell.ModuleRegistry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        )
        val container = (application as CampusNoaApp).container

        setContent {
            CampusNoaTheme {
                val sessionVm: SessionViewModel = viewModel(factory = SessionViewModel.Factory(container))
                val session by sessionVm.state.collectAsStateWithLifecycle()

                when {
                    session.initializing -> StateLoadingView("Starting CampusNoa...")
                    session.user == null -> LoginScreen(
                        signingIn = session.signingIn,
                        error = session.error,
                        onSignIn = sessionVm::signIn
                    )
                    else -> {
                        val user = session.user!!
                        val availableModules = remember(user.role, session.flags) {
                            ModuleRegistry.modulesForRole(user.role, session.flags)
                        }
                        var activeModule by remember { mutableStateOf<AppModule?>(null) }
                        var showAllModules by remember { mutableStateOf(false) }
                        val drawerState = rememberDrawerState(DrawerValue.Closed)
                        val scope = rememberCoroutineScope()

                        // Replay any offline-queued Attendance saves automatically when signed in
                        LaunchedEffect(user.id) {
                            withContext(Dispatchers.IO) {
                                val pending = container.offlineCache.getQueue()
                                for (item in pending) {
                                    if (item.type == "ATTENDANCE_BULK") {
                                        runCatching {
                                            val req = Json.decodeFromString<SaveAttendanceRequest>(item.payloadJson)
                                            container.api.saveAttendance(req)
                                            container.offlineCache.removeFromQueue(item.id)
                                        }
                                    }
                                }
                            }
                        }

                        BackHandler(enabled = activeModule != null || showAllModules || drawerState.isOpen) {
                            when {
                                drawerState.isOpen -> scope.launch { drawerState.close() }
                                showAllModules -> showAllModules = false
                                activeModule != null -> activeModule = null
                            }
                        }

                        ModalNavigationDrawer(
                            drawerState = drawerState,
                            drawerContent = {
                                ModalDrawerSheet(
                                    drawerContainerColor = CampusNoaColors.Navy,
                                    modifier = Modifier.width(300.dp)
                                ) {
                                    Column(modifier = Modifier.fillMaxSize().statusBarsPadding()) {
                                        Column(modifier = Modifier.padding(18.dp)) {
                                            Text("CampusNoa", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                                            Text(
                                                session.school?.name ?: "School ERP",
                                                color = Color(0xFF93C5FD),
                                                fontSize = 13.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                "${user.role.replace('_', ' ')} • ${user.fullName}",
                                                color = Color(0xFFCBD5E1),
                                                fontSize = 11.5.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        HorizontalDivider(color = Color.White.copy(alpha = 0.14f))

                                        LazyColumn(modifier = Modifier.weight(1f), contentPadding = PaddingValues(10.dp)) {
                                            val grouped = availableModules.groupBy { it.section }
                                            grouped.forEach { (section, items) ->
                                                item {
                                                    Text(
                                                        section.uppercase(),
                                                        color = Color(0xFF94A3B8),
                                                        fontSize = 10.sp,
                                                        fontWeight = FontWeight.Bold,
                                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                                    )
                                                }
                                                items(items) { mod ->
                                                    Row(
                                                        modifier = Modifier
                                                            .fillMaxWidth()
                                                            .clip(RoundedCornerShape(10.dp))
                                                            .clickable {
                                                                scope.launch { drawerState.close() }
                                                                showAllModules = false
                                                                activeModule = if (mod.isHome) null else mod
                                                            }
                                                            .padding(horizontal = 10.dp, vertical = 10.dp),
                                                        verticalAlignment = Alignment.CenterVertically,
                                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                                    ) {
                                                        Icon(mod.icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(19.dp))
                                                        Text(mod.label, color = Color.White, fontSize = 13.5.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                    }
                                                }
                                            }
                                        }

                                        HorizontalDivider(color = Color.White.copy(alpha = 0.14f))
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clickable {
                                                    scope.launch { drawerState.close() }
                                                    sessionVm.signOut()
                                                }
                                                .navigationBarsPadding()
                                                .padding(18.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            Icon(Icons.Rounded.Logout, contentDescription = null, tint = Color(0xFFFCA5A5))
                                            Text("Sign Out", color = Color(0xFFFEE2E2), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                        }
                                    }
                                }
                            }
                        ) {
                            Scaffold(
                                containerColor = CampusNoaColors.PageBg,
                                bottomBar = {
                                    // PDF-Inspired 5-Slot Bottom Bar with Raised Center All-Modules Button
                                    val navColors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = CampusNoaColors.ActionBlue,
                                        selectedTextColor = CampusNoaColors.ActionBlue,
                                        indicatorColor = Color(0xFFE0EEFF),
                                        unselectedIconColor = CampusNoaColors.MutedText,
                                        unselectedTextColor = CampusNoaColors.MutedText
                                    )
                                    NavigationBar(containerColor = Color.White, tonalElevation = 4.dp) {
                                        NavigationBarItem(
                                            selected = activeModule == null && !showAllModules,
                                            onClick = { activeModule = null; showAllModules = false },
                                            colors = navColors,
                                            icon = { Icon(Icons.Rounded.Home, contentDescription = "Home") },
                                            label = { Text("Home", fontSize = 10.5.sp) }
                                        )
                                        NavigationBarItem(
                                            selected = activeModule?.key == "attendance",
                                            onClick = {
                                                showAllModules = false
                                                activeModule = availableModules.firstOrNull { it.key == "attendance" }
                                            },
                                            colors = navColors,
                                            icon = { Icon(Icons.Rounded.EventAvailable, contentDescription = "Attendance") },
                                            label = { Text("Attend.", fontSize = 10.5.sp) }
                                        )
                                        NavigationBarItem(
                                            selected = showAllModules,
                                            onClick = { showAllModules = true },
                                            colors = NavigationBarItemDefaults.colors(indicatorColor = Color.Transparent),
                                            icon = {
                                                Box(
                                                    modifier = Modifier
                                                        .size(44.dp)
                                                        .clip(RoundedCornerShape(14.dp))
                                                        .background(CampusNoaColors.ActionBlue),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Icon(Icons.Rounded.GridView, contentDescription = "All Modules", tint = Color.White)
                                                }
                                            },
                                            label = { Text("") }
                                        )
                                        NavigationBarItem(
                                            selected = activeModule?.key == "circulars",
                                            onClick = {
                                                showAllModules = false
                                                activeModule = availableModules.firstOrNull { it.key == "circulars" }
                                            },
                                            colors = navColors,
                                            icon = { Icon(Icons.Rounded.Notifications, contentDescription = "Alerts") },
                                            label = { Text("Alerts", fontSize = 10.5.sp) }
                                        )
                                        NavigationBarItem(
                                            selected = activeModule?.key == "fees",
                                            onClick = {
                                                showAllModules = false
                                                activeModule = availableModules.firstOrNull { it.key == "fees" }
                                                    ?: availableModules.firstOrNull { it.key == "leaves" }
                                            },
                                            colors = navColors,
                                            icon = { Icon(Icons.Rounded.Payments, contentDescription = "Fees") },
                                            label = { Text(if (user.role == "TEACHER") "Leaves" else "Fees", fontSize = 10.5.sp) }
                                        )
                                    }
                                }
                            ) { innerPadding ->
                                Box(modifier = Modifier.fillMaxSize().padding(bottom = innerPadding.calculateBottomPadding())) {
                                    when {
                                        showAllModules -> AllModulesOverlay(
                                            modules = availableModules,
                                            onBack = { showAllModules = false },
                                            onSelect = {
                                                showAllModules = false
                                                activeModule = if (it.isHome) null else it
                                            }
                                        )
                                        user.role.equals("DRIVER", ignoreCase = true) && activeModule == null -> DriverTripScreen(
                                            api = container.api,
                                            onOpenMenu = { scope.launch { drawerState.open() } }
                                        )
                                        activeModule?.key == "attendance" -> AttendanceScreen(
                                            role = user.role,
                                            api = container.api,
                                            cache = container.offlineCache,
                                            flags = session.flags,
                                            activeStudentId = session.activeStudentId,
                                            onBack = { activeModule = null }
                                        )
                                        activeModule?.key == "fees" -> FeesUpiScreen(
                                            role = user.role,
                                            school = session.school,
                                            flags = session.flags,
                                            api = container.api,
                                            activeStudentId = session.activeStudentId,
                                            onBack = { activeModule = null }
                                        )
                                        activeModule?.key == "photos" -> EventPhotosScreen(
                                            api = container.api,
                                            activeStudentId = session.activeStudentId,
                                            onBack = { activeModule = null }
                                        )
                                        activeModule != null -> ModuleListScreen(
                                            module = activeModule!!,
                                            api = container.api,
                                            activeStudentId = session.activeStudentId,
                                            onBack = { activeModule = null }
                                        )
                                        else -> RoleHomeScreen(
                                            user = user,
                                            school = session.school,
                                            flags = session.flags,
                                            api = container.api,
                                            activeStudentId = session.activeStudentId,
                                            availableModules = availableModules,
                                            onOpenMenu = { scope.launch { drawerState.open() } },
                                            onOpenAllModules = { showAllModules = true },
                                            onOpenModule = { activeModule = if (it.isHome) null else it }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AllModulesOverlay(
    modules: List<AppModule>,
    onBack: () -> Unit,
    onSelect: (AppModule) -> Unit
) {
    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(
            title = "All Modules (${modules.size})",
            subtitle = "Synced live with Template Studio",
            showBack = true,
            onBackClick = onBack
        )
        LazyColumn(
            contentPadding = PaddingValues(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            val grouped = modules.groupBy { it.section }
            grouped.forEach { (section, items) ->
                item {
                    Text(
                        section.uppercase(),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = CampusNoaColors.MutedText,
                        modifier = Modifier.padding(top = 6.dp, start = 4.dp)
                    )
                }
                items(items.chunked(3)) { row ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        row.forEach { mod ->
                            QuickServiceTile(
                                label = mod.label,
                                icon = mod.icon,
                                tint = CampusNoaColors.Navy,
                                bgTint = Color(0xFFE8EEF4),
                                modifier = Modifier.weight(1f),
                                onClick = { onSelect(mod) }
                            )
                        }
                        repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
                    }
                }
            }
        }
    }
}
