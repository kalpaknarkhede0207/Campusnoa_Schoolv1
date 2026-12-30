package com.kalviontech.campusnoa.nativeapp.ui.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kalviontech.campusnoa.nativeapp.core.design.CampusNoaButton
import com.kalviontech.campusnoa.nativeapp.core.design.CampusNoaCard
import com.kalviontech.campusnoa.nativeapp.core.design.CampusNoaColors

@Composable
fun LoginScreen(
    signingIn: Boolean,
    error: String?,
    onSignIn: (String, String) -> Unit
) {
    var identifier by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CampusNoaColors.PageBg)
            .verticalScroll(rememberScrollState())
            .imePadding()
    ) {
        // Brand Hero Header
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(CampusNoaColors.Navy)
                .statusBarsPadding()
                .padding(horizontal = 24.dp, vertical = 36.dp)
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(Color.White.copy(alpha = 0.14f))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        "CampusNoa by Kalvion Technologies",
                        color = Color(0xFFDDF2ED),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Text(
                    "One App.\nEvery School Moment.",
                    color = Color.White,
                    fontSize = 28.sp,
                    lineHeight = 34.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "Principals, Teachers, Parents & Drivers — your role opens automatically after sign in.",
                    color = Color(0xFFD1FAE5),
                    fontSize = 13.5.sp,
                    lineHeight = 19.sp
                )
            }
        }

        // Unified Role-Free Login Form
        CampusNoaCard(
            modifier = Modifier.padding(18.dp),
            contentPadding = 20.dp
        ) {
            Text(
                "Welcome back",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = CampusNoaColors.Navy
            )
            Text(
                "Sign in with your mobile number, email, or Staff ID.",
                fontSize = 13.sp,
                color = CampusNoaColors.MutedText,
                modifier = Modifier.padding(top = 2.dp, bottom = 14.dp)
            )

            if (!error.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 12.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(CampusNoaColors.DangerTint)
                        .padding(12.dp)
                ) {
                    Text(error, color = CampusNoaColors.Danger, fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold)
                }
            }

            OutlinedTextField(
                value = identifier,
                onValueChange = { identifier = it },
                label = { Text("Mobile, Email, or Staff ID") },
                leadingIcon = { Icon(Icons.Rounded.Person, contentDescription = null) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(Modifier.height(12.dp))

            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Password") },
                leadingIcon = { Icon(Icons.Rounded.Lock, contentDescription = null) },
                trailingIcon = {
                    IconButton(onClick = { showPassword = !showPassword }) {
                        Icon(
                            if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                            contentDescription = "Toggle password"
                        )
                    }
                },
                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                singleLine = true,
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(Modifier.height(18.dp))

            CampusNoaButton(
                text = "Sign In to CampusNoa",
                loading = signingIn,
                onClick = { onSignIn(identifier, password) },
                icon = Icons.Rounded.ArrowForward,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
