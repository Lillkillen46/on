plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "se.claudeisland.phone"
    compileSdk = 35

    defaultConfig {
        applicationId = "se.claudeisland.phone"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // Nyckeln skapas av GitHub Actions (se .github/workflows/android.yml)
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KS_FILE") ?: "release.p12")
            storeType = "pkcs12"
            storePassword = System.getenv("KS_PASS") ?: ""
            keyAlias = System.getenv("KS_ALIAS") ?: "island"
            keyPassword = System.getenv("KS_PASS") ?: ""
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    packaging { resources { excludes += setOf("META-INF/versions/9/OSGI-INF/MANIFEST.MF") } }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("org.bouncycastle:bcprov-jdk18on:1.79")
    implementation("com.journeyapps:zxing-android-embedded:4.3.0")
}
