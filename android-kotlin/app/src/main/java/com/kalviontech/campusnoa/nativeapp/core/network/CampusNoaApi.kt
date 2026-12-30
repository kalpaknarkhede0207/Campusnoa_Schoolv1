package com.kalviontech.campusnoa.nativeapp.core.network

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query
import retrofit2.http.Url

@Serializable
data class LoginRequest(val identifier: String, val password: String)

@Serializable
data class AuthUserDto(
    val id: String,
    val email: String = "",
    val fullName: String = "",
    val role: String = "",
    val schoolId: String? = null,
    val staffId: String? = null,
    val studentId: String? = null
)

@Serializable
data class SchoolDto(
    val id: String,
    val name: String = "CampusNoa School",
    val code: String = "",
    val session: String = "2026-2027",
    val city: String = "",
    val state: String = "",
    val contactNumber: String = "",
    val enabledModules: JsonElement? = null,
    val templateConfig: JsonElement? = null
)

@Serializable
data class LoginResponse(val token: String, val user: AuthUserDto)

@Serializable
data class MeResponse(val user: AuthUserDto)

@Serializable
data class SchoolsResponse(val schools: List<SchoolDto> = emptyList())

@Serializable
data class CheckInRequest(val staffId: String, val checkInLat: Double, val checkInLng: Double)

@Serializable
data class AttendanceEntryReq(val studentId: String, val status: String)

@Serializable
data class SaveAttendanceRequest(
    val className: String,
    val section: String,
    val date: String,
    val entries: List<AttendanceEntryReq>
)

@Serializable
data class FeePayRequest(
    val amount: Double,
    val paymentMode: String = "UPI",
    val transactionRef: String,
    val feeHead: String = "Tuition Fee",
    val remarks: String? = null
)

@Serializable
data class DriverTripRequest(val isOnline: Boolean)

@Serializable
data class DriverLocationRequest(val lat: Double, val lng: Double, val speedKmH: Int = 0)

@Serializable
data class DriverBoardingRequest(
    val studentId: String,
    val tripType: String,
    val action: String,
    val stopName: String
)

interface CampusNoaApi {
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @GET("auth/me")
    suspend fun me(): MeResponse

    @GET("schools")
    suspend fun schools(): SchoolsResponse

    @GET("dashboard/overview")
    suspend fun principalOverview(): JsonObject

    @GET("teacher/overview")
    suspend fun teacherOverview(): JsonObject

    @GET("teacher/students")
    suspend fun teacherStudents(): JsonObject

    @POST("attendance/bulk")
    suspend fun saveAttendance(@Body body: SaveAttendanceRequest): JsonObject

    @GET("parent-portal/overview")
    suspend fun parentOverview(@Query("studentId") studentId: String? = null): JsonObject

    @GET("parent-portal/siblings")
    suspend fun parentSiblings(): JsonObject

    @GET("parent-portal/photos")
    suspend fun parentPhotos(@Query("studentId") studentId: String? = null): JsonObject

    @POST("parent-portal/fees/pay")
    suspend fun submitParentUpiPayment(
        @Query("studentId") studentId: String?,
        @Body body: FeePayRequest
    ): JsonObject

    @POST("staff/attendance/check-in")
    suspend fun staffCheckIn(@Body body: CheckInRequest): JsonObject

    @GET("driver/route")
    suspend fun driverRoute(): JsonObject

    @POST("driver/trip-status")
    suspend fun driverTripStatus(@Body body: DriverTripRequest): JsonObject

    @POST("driver/location")
    suspend fun driverLocation(@Body body: DriverLocationRequest): JsonObject

    @POST("driver/boarding")
    suspend fun driverBoarding(@Body body: DriverBoardingRequest): JsonObject

    @GET
    suspend fun getDynamic(@Url url: String): JsonObject
}
