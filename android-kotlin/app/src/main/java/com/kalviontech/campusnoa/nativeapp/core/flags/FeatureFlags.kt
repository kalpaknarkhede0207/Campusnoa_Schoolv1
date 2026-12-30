package com.kalviontech.campusnoa.nativeapp.core.flags

import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/**
 * Single source of truth for Template Studio toggles synced from the backend.
 * Mirrors web/lib/auth-context.tsx and backend/src/middleware/subFeatureAccess.ts.
 */
data class FeatureFlags(
    val enabledModules: Map<String, Boolean> = emptyMap(),
    val licensedModules: Map<String, Boolean> = emptyMap(),
    val enabledSubFeatures: Map<String, Map<String, Boolean>> = emptyMap(),
    val checkInWindowEnabled: Boolean = false,
    val checkInStartTime: String = "07:30",
    val checkInEndTime: String = "09:30"
) {
    fun isModuleEnabled(moduleKey: String?): Boolean {
        if (moduleKey.isNullOrBlank()) return true
        if (licensedModules[moduleKey] == false) return false
        if (enabledModules[moduleKey] == false) return false
        return true
    }

    fun isFeatureEnabled(moduleKey: String, featureKey: String, defaultValue: Boolean = true): Boolean {
        if (!isModuleEnabled(moduleKey)) return false
        return enabledSubFeatures[moduleKey]?.get(featureKey) ?: defaultValue
    }

    companion object {
        fun fromJson(enabledModulesJson: JsonElement?, templateConfigJson: JsonElement?): FeatureFlags {
            val enabled = mutableMapOf<String, Boolean>()
            (enabledModulesJson as? JsonObject)?.forEach { (k, v) ->
                v.jsonPrimitive.booleanOrNull?.let { enabled[k] = it }
            }

            val licensed = mutableMapOf<String, Boolean>()
            val subFeatures = mutableMapOf<String, Map<String, Boolean>>()
            var winEnabled = false
            var winStart = "07:30"
            var winEnd = "09:30"

            val cfg = templateConfigJson as? JsonObject
            if (cfg != null) {
                (cfg["licensedModules"] as? JsonObject)?.forEach { (k, v) ->
                    v.jsonPrimitive.booleanOrNull?.let { licensed[k] = it }
                }
                (cfg["enabledSubFeatures"] as? JsonObject)?.forEach { (modKey, subVal) ->
                    val inner = mutableMapOf<String, Boolean>()
                    (subVal as? JsonObject)?.forEach { (fKey, fVal) ->
                        fVal.jsonPrimitive.booleanOrNull?.let { inner[fKey] = it }
                    }
                    subFeatures[modKey] = inner
                }
                val win = cfg["staffCheckInWindow"] as? JsonObject
                if (win != null) {
                    winEnabled = win["enabled"]?.jsonPrimitive?.booleanOrNull ?: false
                    winStart = win["startTime"]?.jsonPrimitive?.content ?: "07:30"
                    winEnd = win["endTime"]?.jsonPrimitive?.content ?: "09:30"
                }
            }

            return FeatureFlags(enabled, licensed, subFeatures, winEnabled, winStart, winEnd)
        }
    }
}
