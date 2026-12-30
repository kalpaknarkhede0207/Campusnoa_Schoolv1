package com.kalviontech.campusnoa.nativeapp.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.kalviontech.campusnoa.nativeapp.AppContainer
import com.kalviontech.campusnoa.nativeapp.core.flags.FeatureFlags
import com.kalviontech.campusnoa.nativeapp.core.network.AuthUserDto
import com.kalviontech.campusnoa.nativeapp.core.network.LoginRequest
import com.kalviontech.campusnoa.nativeapp.core.network.SchoolDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class SessionState(
    val initializing: Boolean = true,
    val user: AuthUserDto? = null,
    val school: SchoolDto? = null,
    val flags: FeatureFlags = FeatureFlags(),
    val activeStudentId: String? = null,
    val signingIn: Boolean = false,
    val error: String? = null
)

class SessionViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(SessionState())
    val state: StateFlow<SessionState> = _state.asStateFlow()

    init {
        restoreSession()
    }

    private fun restoreSession() {
        viewModelScope.launch {
            val savedToken = withContext(Dispatchers.IO) { container.tokenStore.token }
            if (savedToken.isNullOrBlank()) {
                _state.value = SessionState(initializing = false)
                return@launch
            }
            try {
                val (user, school) = withContext(Dispatchers.IO) {
                    val me = container.api.me().user
                    val schools = container.api.schools().schools
                    val savedSchool = container.tokenStore.schoolId
                    val picked = schools.firstOrNull { it.id == savedSchool } ?: schools.firstOrNull()
                    if (picked != null) container.tokenStore.schoolId = picked.id
                    me to picked
                }
                _state.value = SessionState(
                    initializing = false,
                    user = user,
                    school = school,
                    flags = FeatureFlags.fromJson(school?.enabledModules, school?.templateConfig),
                    activeStudentId = withContext(Dispatchers.IO) { container.tokenStore.activeStudentId ?: user.studentId }
                )
            } catch (_: Exception) {
                withContext(Dispatchers.IO) { container.tokenStore.clear() }
                _state.value = SessionState(initializing = false)
            }
        }
    }

    fun signIn(identifier: String, password: String) {
        if (identifier.isBlank() || password.isBlank()) {
            _state.value = _state.value.copy(error = "Enter your email/mobile/Staff ID and password.")
            return
        }
        viewModelScope.launch {
            _state.value = _state.value.copy(signingIn = true, error = null)
            try {
                val (user, school) = withContext(Dispatchers.IO) {
                    val res = container.api.login(LoginRequest(identifier.trim(), password))
                    container.tokenStore.token = res.token
                    container.tokenStore.schoolId = res.user.schoolId
                    container.tokenStore.activeStudentId = res.user.studentId
                    val schools = container.api.schools().schools
                    val picked = schools.firstOrNull { it.id == res.user.schoolId } ?: schools.firstOrNull()
                    if (picked != null) container.tokenStore.schoolId = picked.id
                    res.user to picked
                }
                _state.value = SessionState(
                    initializing = false,
                    user = user,
                    school = school,
                    flags = FeatureFlags.fromJson(school?.enabledModules, school?.templateConfig),
                    activeStudentId = user.studentId
                )
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    signingIn = false,
                    error = e.message?.take(140) ?: "Sign in failed. Check your credentials."
                )
            }
        }
    }

    fun selectStudent(studentId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            container.tokenStore.activeStudentId = studentId
        }
        _state.value = _state.value.copy(activeStudentId = studentId)
    }

    fun refreshSchool() {
        viewModelScope.launch {
            try {
                val school = withContext(Dispatchers.IO) {
                    val schools = container.api.schools().schools
                    val sid = container.tokenStore.schoolId
                    schools.firstOrNull { it.id == sid } ?: schools.firstOrNull()
                }
                if (school != null) {
                    _state.value = _state.value.copy(
                        school = school,
                        flags = FeatureFlags.fromJson(school.enabledModules, school.templateConfig)
                    )
                }
            } catch (_: Exception) {
                // Keep cached flags offline
            }
        }
    }

    fun signOut() {
        viewModelScope.launch(Dispatchers.IO) {
            container.tokenStore.clear()
        }
        _state.value = SessionState(initializing = false)
    }

    class Factory(private val container: AppContainer) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return SessionViewModel(container) as T
        }
    }
}
