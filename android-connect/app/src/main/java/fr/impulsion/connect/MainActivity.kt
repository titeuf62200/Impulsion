package fr.impulsion.connect

import android.os.Bundle
import android.net.Uri
import android.webkit.*
import androidx.webkit.WebViewAssetLoader
import androidx.lifecycle.Lifecycle
import android.content.Intent
import android.graphics.Color
import android.widget.*
import android.view.View
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId
import java.time.Instant

/** Foreground, read-only exporter. No network permission, no background collection. */
class MainActivity : ComponentActivity() {
    private var dashboard: WebView? = null
    private var fileResult: ValueCallback<Array<Uri>>? = null
    private val pickFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        fileResult?.onReceiveValue(uri?.let { arrayOf(it) })
        fileResult = null
    }
    private var client: HealthConnectClient? = null
    private lateinit var status: TextView
    private var pendingJson: String? = null
    private val permissions = setOf(
        HealthPermission.getReadPermission(LeanBodyMassRecord::class),
        HealthPermission.getReadPermission(BoneMassRecord::class),
        HealthPermission.getReadPermission(BodyWaterMassRecord::class),
        HealthPermission.getReadPermission(Vo2MaxRecord::class),
        HealthPermission.getReadPermission(BasalMetabolicRateRecord::class),
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getReadPermission(BodyFatRecord::class)
    )
    private val requestPermissions = registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { granted ->
        status.text = "${granted.size} autorisation(s) accordée(s). Export possible avec les autorisations disponibles."
    }
    private val saveFile = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        val data = pendingJson
        pendingJson = null
        if (uri != null && data != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { it.write(data.toByteArray(Charsets.UTF_8)) }
                    ?: error("Destination indisponible")
                status.text = "Export terminé. Ouvre IMPULSION > Santé > Importer des mesures et sélectionne ce fichier."
            } catch (e: Exception) { status.text = "Export impossible. Réessaie avec un autre emplacement." }
        } else status.text = "Export annulé."
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(32, 48, 32, 32); setBackgroundColor(Color.WHITE) }
        val header = TextView(this).apply { text = "IMPULSION / CONNECT"; textSize = 25f; setTextColor(Color.rgb(235,78,32)) }
        root.addView(header)
        root.addView(TextView(this).apply { text = "Passerelle Android · Lecture seule\nLes données de santé autorisées restent sur ton téléphone. L’export JSON est déclenché par toi et ne transmet rien automatiquement sur Internet. Tu peux retirer les autorisations dans Health Connect. Le fichier contient des données sensibles : conserve-le en lieu sûr et supprime-le après import si souhaité.\n"; textSize = 16f })
        status = TextView(this).apply { text = "Vérification de Health Connect…"; textSize = 16f }
        root.addView(status)
        val authorize = Button(this).apply { text = "Choisir mes autorisations"; isEnabled = false }
        val export = Button(this).apply { text = "Exporter les 7 derniers jours"; isEnabled = false }
        root.addView(Button(this).apply {
            text = "Ouvrir IMPULSION · espace hors ligne"
            setOnClickListener { openDashboard() }
        })
        root.addView(TextView(this).apply {
            text = "Espace distinct du navigateur. Dans Santé, active la synchronisation pour ton profil. Retour Android pour quitter. Les scans en ligne et téléchargements ne sont disponibles que sur le site."
        })
        root.addView(authorize); root.addView(export)
        val scroll = ScrollView(this).apply { addView(root) }; setContentView(scroll)
        if (intent.action == "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" || intent.action == Intent.ACTION_VIEW_PERMISSION_USAGE) {
            status.text = "Confidentialité : lecture facultative uniquement, export local à ta demande."
        }
        when (HealthConnectClient.getSdkStatus(this)) {
            HealthConnectClient.SDK_AVAILABLE -> { client = HealthConnectClient.getOrCreate(this); authorize.isEnabled = true; export.isEnabled = true; status.text = "Health Connect disponible. Autorise les données que tu souhaites partager." }
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> status.text = "Installe ou mets à jour Health Connect dans les paramètres Android / Play Store."
            else -> status.text = "Health Connect indisponible sur cet appareil."
        }
        authorize.setOnClickListener { requestPermissions.launch(permissions) }
        export.setOnClickListener {
            val hc = client ?: return@setOnClickListener
            export.isEnabled = false
            lifecycleScope.launch {
                try {
                    val granted = hc.permissionController.getGrantedPermissions()
                    if (granted.intersect(permissions).isEmpty()) { status.text = "Aucune donnée autorisée."; return@launch }
                    val json = readWeek(hc, granted)
                    pendingJson = json.toString(2)
                    saveFile.launch("impulsion-sante-${LocalDate.now()}.json")
                } catch (_: Exception) { status.text = "Lecture impossible. Vérifie les autorisations et la synchronisation Samsung Health." }
                finally { export.isEnabled = true }
            }
        }
    }
    private val dashboardUrl = "https://appassets.androidplatform.net/assets/index.html"

    private fun openDashboard() {
        val assets = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        val view = WebView(this)
        dashboard = view
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
        }
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? =
                assets.shouldInterceptRequest(r.url)
            override fun onPageFinished(v: WebView, url: String) {
                if (url == dashboardUrl) refreshDashboard()
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, callback: ValueCallback<Array<Uri>>,
                                           params: WebChromeClient.FileChooserParams): Boolean {
                if (v.url != dashboardUrl) return false
                fileResult?.onReceiveValue(null)
                fileResult = callback
                pickFile.launch(arrayOf("application/json", "text/csv", "image/*"))
                return true
            }
        }
        setContentView(view)
        view.loadUrl(dashboardUrl)
    }

    override fun onResume() {
        super.onResume()
        refreshDashboard()
    }

    private fun refreshDashboard() {
        val view = dashboard ?: return
        val hc = client ?: return
        if (view.url != dashboardUrl) return
        view.evaluateJavascript("window.syncKey?.() || null") { binding ->
            if (binding == null || binding == "null" || !binding.matches(Regex("\"[a-z0-9]+\""))) return@evaluateJavascript
            lifecycleScope.launch {
                try {
                    val granted = hc.permissionController.getGrantedPermissions()
                    val data = readWeek(hc, granted)
                    if (dashboard === view && view.url == dashboardUrl &&
                        lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                        view.evaluateJavascript("window.receiveWeek($binding,$data)", null)
                    }
                } catch (_: Exception) {
                    status.text = "Synchronisation impossible. Vérifie Health Connect."
                    Toast.makeText(this@MainActivity, status.text, Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    override fun onDestroy() {
        dashboard?.destroy()
        dashboard = null
        super.onDestroy()
    }

    private suspend fun readWeek(hc: HealthConnectClient, granted: Set<String>): JSONObject {
        val zone = ZoneId.systemDefault()
        val days = JSONArray()
        for (i in 6 downTo 0) {
            val day = LocalDate.now(zone).minusDays(i.toLong())
            val start = day.atStartOfDay(zone).toInstant()
            val end = minOf(day.plusDays(1).atStartOfDay(zone).toInstant(), Instant.now())
            if (!start.isBefore(end)) continue
            val range = TimeRangeFilter.between(start, end)
            val row = JSONObject().put("date", day.toString())
            // Aggregates avoid double-counting activity/sleep according to Health Connect source priorities.
            if (HealthPermission.getReadPermission(StepsRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(StepsRecord.COUNT_TOTAL), range))[StepsRecord.COUNT_TOTAL]?.let { row.put("steps", it) }
            }
            if (HealthPermission.getReadPermission(ExerciseSessionRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL), range))[ExerciseSessionRecord.EXERCISE_DURATION_TOTAL]?.let { row.put("minutes", it.toMillis()/60000.0) }
            }
            if (HealthPermission.getReadPermission(SleepSessionRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL), range))[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.let { row.put("sleep", it.toMillis()/3600000.0) }
            }
            if (HealthPermission.getReadPermission(HeartRateRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(HeartRateRecord.BPM_AVG), range))[HeartRateRecord.BPM_AVG]?.let { row.put("heartRate", it) }
            }
            if (HealthPermission.getReadPermission(RestingHeartRateRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(RestingHeartRateRecord.BPM_AVG), range))[RestingHeartRateRecord.BPM_AVG]?.let { row.put("restingHeartRate", it) }
            }
            if (HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL), range))[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.let { row.put("activeCalories", it.inKilocalories) }
            }
            if (HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class) in granted) {
                hc.aggregate(AggregateRequest(setOf(TotalCaloriesBurnedRecord.ENERGY_TOTAL), range))[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.let { row.put("totalCalories", it.inKilocalories) }
            }
            if (HealthPermission.getReadPermission(WeightRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(WeightRecord::class, range, ascendingOrder = false, pageSize = 1)).records.firstOrNull()?.let { row.put("weight", it.weight.inKilograms) }
            }
            if (HealthPermission.getReadPermission(BodyFatRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(BodyFatRecord::class, range, ascendingOrder = false, pageSize = 1)).records.firstOrNull()?.let { row.put("bodyFat", it.percentage.value) }
            }
            if (HealthPermission.getReadPermission(LeanBodyMassRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(LeanBodyMassRecord::class, range, ascendingOrder = false, pageSize = 1))
                    .records.firstOrNull()?.let { row.put("leanMass", it.mass.inKilograms) }
            }
            if (HealthPermission.getReadPermission(BoneMassRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(BoneMassRecord::class, range, ascendingOrder = false, pageSize = 1))
                    .records.firstOrNull()?.let { row.put("boneMass", it.mass.inKilograms) }
            }
            if (HealthPermission.getReadPermission(BodyWaterMassRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(BodyWaterMassRecord::class, range, ascendingOrder = false, pageSize = 1))
                    .records.firstOrNull()?.let { row.put("waterMass", it.mass.inKilograms) }
            }
            if (HealthPermission.getReadPermission(Vo2MaxRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(Vo2MaxRecord::class, range, ascendingOrder = false, pageSize = 1))
                    .records.firstOrNull()?.let { row.put("vo2max", it.vo2MillilitersPerMinuteKilogram) }
            }
            if (HealthPermission.getReadPermission(BasalMetabolicRateRecord::class) in granted) {
                hc.readRecords(ReadRecordsRequest(BasalMetabolicRateRecord::class, range, ascendingOrder = false, pageSize = 1))
                    .records.firstOrNull()?.let { row.put("bmr", it.basalMetabolicRate.inKilocaloriesPerDay) }
            }
            if (row.length() > 1) days.put(row)
        }
        return JSONObject().put("schema", "impulsion-health-v1").put("days", days)
    }
}
