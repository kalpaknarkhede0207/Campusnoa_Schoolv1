package com.kalviontech.campusnoa.nativeapp.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.*
import com.kalviontech.campusnoa.nativeapp.core.flags.FeatureFlags
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.core.network.FeePayRequest
import com.kalviontech.campusnoa.nativeapp.core.network.SchoolDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.*

@Composable
fun FeesUpiScreen(
    role: String,
    school: SchoolDto?,
    flags: FeatureFlags,
    api: CampusNoaApi,
    activeStudentId: String?,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val upiEnabled = flags.isFeatureEnabled("fees", "upiQrPayments", true)

    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var overview by remember { mutableStateOf<JsonObject?>(null) }
    var showPayDialog by remember { mutableStateOf(false) }
    var utrInput by remember { mutableStateOf("") }
    var payMsg by remember { mutableStateOf<String?>(null) }
    var submitting by remember { mutableStateOf(false) }
    var secondsLeft by remember { mutableIntStateOf(120) }
    var tick by remember { mutableIntStateOf(0) }

    val templateCfg = school?.templateConfig as? JsonObject
    val upiId = templateCfg?.get("upiId")?.jsonPrimitive?.contentOrNull.orEmpty()
    val payeeName = templateCfg?.get("upiPayeeName")?.jsonPrimitive?.contentOrNull
        ?.ifBlank { school?.name ?: "CampusNoa School" } ?: "CampusNoa School"

    LaunchedEffect(activeStudentId, tick) {
        loading = true
        error = null
        try {
            overview = withContext(Dispatchers.IO) {
                if (role.uppercase() == "PARENT") api.parentOverview(activeStudentId)
                else api.getDynamic("fees/payments")
            }
        } catch (e: Exception) {
            error = e.message?.take(120) ?: "Unable to load fees."
        } finally {
            loading = false
        }
    }

    LaunchedEffect(showPayDialog) {
        if (showPayDialog) {
            secondsLeft = 120
            while (secondsLeft > 0 && showPayDialog) {
                delay(1000)
                secondsLeft--
            }
        }
    }

    val kpis = overview?.get("kpis") as? JsonObject
    val totalFee = kpis?.get("totalFee")?.jsonPrimitive?.longOrNull ?: 0L
    val paidAmount = kpis?.get("paidAmount")?.jsonPrimitive?.longOrNull ?: 0L
    val balance = kpis?.get("balance")?.jsonPrimitive?.longOrNull ?: 0L
    val payments = (overview?.get("feePayments") as? JsonArray ?: overview?.get("payments") as? JsonArray)
        ?.mapNotNull { it as? JsonObject } ?: emptyList()

    Column(modifier = Modifier.fillMaxSize().background(CampusNoaColors.PageBg)) {
        CampusNoaTopBar(title = "Fees & Receipts", subtitle = payeeName, showBack = true, onBackClick = onBack)

        when {
            loading -> StateLoadingView("Loading fee ledger...")
            error != null -> StateErrorView(error!!) { tick++ }
            else -> LazyColumn(
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (role.uppercase() == "PARENT") {
                    item {
                        // PDF-style 4-Box Fee Summary
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            FeeStatBox("Total Fee", "₹$totalFee", CampusNoaColors.Navy, Color(0xFFEFF6FF), Modifier.weight(1f))
                            FeeStatBox("Paid Amount", "₹$paidAmount", CampusNoaColors.Teal, CampusNoaColors.SuccessTint, Modifier.weight(1f))
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            FeeStatBox("Balance Due", "₹$balance", if (balance > 0) CampusNoaColors.AmberWarn else CampusNoaColors.Teal, if (balance > 0) CampusNoaColors.AmberTint else CampusNoaColors.SuccessTint, Modifier.weight(1f))
                            FeeStatBox("Status", if (balance <= 0) "PAID" else "DUE", if (balance <= 0) CampusNoaColors.Teal else CampusNoaColors.Danger, if (balance <= 0) CampusNoaColors.SuccessTint else CampusNoaColors.DangerTint, Modifier.weight(1f))
                        }
                    }

                    if (balance > 0 && upiEnabled) {
                        item {
                            CampusNoaButton(
                                text = "Pay ₹$balance via UPI (2-Min Timer)",
                                icon = Icons.Rounded.QrCode2,
                                containerColor = CampusNoaColors.Teal,
                                modifier = Modifier.fillMaxWidth(),
                                onClick = {
                                    payMsg = null
                                    utrInput = ""
                                    showPayDialog = true
                                }
                            )
                        }
                    }
                }

                if (!payMsg.isNullOrBlank()) {
                    item {
                        CampusNoaCard(containerColor = CampusNoaColors.SuccessTint, borderColor = CampusNoaColors.Teal.copy(alpha = 0.3f)) {
                            Text(payMsg!!, color = CampusNoaColors.Teal, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                    }
                }

                item {
                    Text("Receipts & Payment History (${payments.size})", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                }

                if (payments.isEmpty()) {
                    item { StateEmptyView("No payments yet", "Completed receipts will appear here.") }
                } else {
                    items(payments) { p ->
                        val receiptNo = p["receiptNo"]?.jsonPrimitive?.contentOrNull ?: "Receipt"
                        val amount = p["amount"]?.jsonPrimitive?.longOrNull ?: 0L
                        val mode = p["paymentMode"]?.jsonPrimitive?.contentOrNull ?: "UPI"
                        val status = p["status"]?.jsonPrimitive?.contentOrNull ?: "PENDING"
                        val date = p["paymentDate"]?.jsonPrimitive?.contentOrNull ?: ""
                        CampusNoaCard(contentPadding = 12.dp) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column {
                                    Text(receiptNo, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = CampusNoaColors.Navy)
                                    Text("$mode • $date", fontSize = 12.sp, color = CampusNoaColors.MutedText)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("₹$amount", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = CampusNoaColors.Navy)
                                    StatusPill(
                                        text = status,
                                        tint = if (status == "SUCCESS") CampusNoaColors.Teal else CampusNoaColors.AmberWarn,
                                        bgTint = if (status == "SUCCESS") CampusNoaColors.SuccessTint else CampusNoaColors.AmberTint
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showPayDialog) {
        AlertDialog(
            onDismissRequest = { showPayDialog = false },
            title = {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.Timer, contentDescription = null, tint = if (secondsLeft < 30) CampusNoaColors.Danger else CampusNoaColors.Teal)
                    Text("UPI Payment • ${secondsLeft / 60}:${"%02d".format(secondsLeft % 60)}", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                }
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (upiId.isNotBlank()) {
                        Text("Pay ₹$balance to $upiId ($payeeName)", fontSize = 13.sp, color = CampusNoaColors.Navy, fontWeight = FontWeight.SemiBold)
                        CampusNoaButton(
                            text = "Open PhonePe / GPay / Paytm",
                            containerColor = CampusNoaColors.ActionBlue,
                            enabled = secondsLeft > 0,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = {
                                val uri = Uri.parse("upi://pay?pa=${Uri.encode(upiId)}&pn=${Uri.encode(payeeName)}&am=$balance&cu=INR")
                                runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                            }
                        )
                    } else {
                        Text("School UPI ID is not configured yet in Template Studio.", color = CampusNoaColors.AmberWarn, fontSize = 12.5.sp)
                    }

                    OutlinedTextField(
                        value = utrInput,
                        onValueChange = { utrInput = it },
                        label = { Text("Enter 12-Digit UPI UTR / Ref No.") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                TextButton(
                    enabled = secondsLeft > 0 && utrInput.trim().length >= 6 && !submitting,
                    onClick = {
                        scope.launch {
                            submitting = true
                            try {
                                withContext(Dispatchers.IO) {
                                    api.submitParentUpiPayment(
                                        activeStudentId,
                                        FeePayRequest(amount = balance.toDouble(), transactionRef = utrInput.trim())
                                    )
                                }
                                showPayDialog = false
                                payMsg = "UTR submitted for Principal verification!"
                                tick++
                            } catch (e: Exception) {
                                payMsg = e.message?.take(100) ?: "Could not submit UTR."
                            } finally {
                                submitting = false
                            }
                        }
                    }
                ) {
                    Text(if (submitting) "Submitting..." else "Submit UTR", fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showPayDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun FeeStatBox(label: String, value: String, color: Color, bg: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(bg)
            .padding(14.dp)
    ) {
        Text(label, fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold, color = color)
        Text(value, fontSize = 19.sp, fontWeight = FontWeight.Bold, color = color, modifier = Modifier.padding(top = 2.dp))
    }
}
