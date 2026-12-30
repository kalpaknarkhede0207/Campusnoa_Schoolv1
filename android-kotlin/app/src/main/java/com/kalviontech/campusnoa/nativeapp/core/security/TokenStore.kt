package com.kalviontech.campusnoa.nativeapp.core.security

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class TokenStore(context: Context) {
    private val prefs: SharedPreferences by lazy {
        val masterKey = MasterKey.Builder(context)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            context,
            "campusnoa_secure_prefs",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    var token: String?
        get() = prefs.getString("jwt_token", null)
        set(value) = prefs.edit().putString("jwt_token", value).apply()

    var schoolId: String?
        get() = prefs.getString("active_school_id", null)
        set(value) = prefs.edit().putString("active_school_id", value).apply()

    var activeStudentId: String?
        get() = prefs.getString("active_student_id", null)
        set(value) = prefs.edit().putString("active_student_id", value).apply()

    fun clear() {
        prefs.edit().clear().apply()
    }
}
