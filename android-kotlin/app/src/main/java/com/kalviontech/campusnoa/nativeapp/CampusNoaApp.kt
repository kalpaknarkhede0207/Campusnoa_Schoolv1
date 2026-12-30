package com.kalviontech.campusnoa.nativeapp

import android.app.Application
import com.kalviontech.campusnoa.nativeapp.core.network.ApiClient
import com.kalviontech.campusnoa.nativeapp.core.network.CampusNoaApi
import com.kalviontech.campusnoa.nativeapp.core.security.TokenStore
import com.kalviontech.campusnoa.nativeapp.data.local.OfflineCache

class AppContainer(app: Application) {
    val tokenStore = TokenStore(app)
    val offlineCache = OfflineCache(app)
    val api: CampusNoaApi = ApiClient.create(tokenStore)
}

class CampusNoaApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
