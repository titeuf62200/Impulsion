plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
    namespace = "fr.impulsion.connect"
    compileSdk = 36
    defaultConfig { applicationId = "fr.impulsion.connect"; minSdk = 28; targetSdk = 36; versionCode = 1; versionName = "0.1" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.1")
    implementation("androidx.health.connect:connect-client:1.1.0")
}

// Copy only the reviewed web client, never exports or user profiles.
val bundleClient by tasks.registering(Sync::class) {
    from(rootProject.projectDir.parentFile) {
        include("index.html", "daily.js", "pictos.js", "coach.js", "personal.js", "studio.js", "studio.css", "embleme-impulsion.webp", "logo-impulsion.webp")
    }
    into(layout.buildDirectory.dir("generated/impulsion"))
}
android.sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/impulsion"))
tasks.named("preBuild").configure { dependsOn(bundleClient) }
dependencies { implementation("androidx.webkit:webkit:1.12.1") }
