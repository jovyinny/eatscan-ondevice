import groovy.json.JsonSlurper
import javax.xml.parsers.DocumentBuilderFactory
import org.w3c.dom.Element

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

android {
    namespace = "com.eatscan.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.eatscan.app"
        minSdk = 26
        targetSdk = 35
        // A release tag sets these in CI; local builds keep the defaults.
        versionCode = providers.environmentVariable("VERSION_CODE").orNull?.toInt() ?: 1
        versionName = providers.environmentVariable("VERSION_NAME").orNull ?: "0.1.0"
    }

    val keystore = providers.environmentVariable("KEYSTORE_FILE").orNull
    signingConfigs {
        if (keystore != null) create("release") {
            storeFile = file(keystore)
            storePassword = providers.environmentVariable("KEYSTORE_PASSWORD").get()
            keyAlias = "eatscan"
            keyPassword = storePassword
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Without a keystore the release APK is signed with the debug key so it still installs.
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir("../../models/catalog")
    sourceSets["main"].assets.srcDir("../../models/rules")

    // One APK per chip type: each phone downloads only the runtime it can use.
    splits {
        abi {
            isEnable = true
            reset()
            include("arm64-v8a", "armeabi-v7a", "x86_64")
            isUniversalApk = false
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("androidx.exifinterface:exifinterface:1.3.7")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.navigation:navigation-compose:2.8.5")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.22.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
}


/** Turns design/tokens.json and design/svg into Android colours, drawables and a Tokens object. */
abstract class DesignTask : DefaultTask() {
    @get:InputDirectory abstract val designDir: DirectoryProperty
    @get:OutputDirectory abstract val resDir: DirectoryProperty
    @get:OutputDirectory abstract val kotlinDir: DirectoryProperty

    private fun color(hex: Any?) = "Color(0xFF" + hex.toString().removePrefix("#").uppercase() + ")"

    @TaskAction
    fun generate() {
        val design = designDir.get().asFile
        val res = resDir.get().asFile.apply { deleteRecursively() }
        val kt = kotlinDir.get().asFile.apply { deleteRecursively() }

        @Suppress("UNCHECKED_CAST")
        val tokens = JsonSlurper().parse(File(design, "tokens.json")) as Map<String, Any?>
        File(res, "values").mkdirs()
        File(res, "values/design.xml").writeText(
            "<resources>\n    <color name=\"brand\">${tokens["brand"]}</color>\n</resources>\n",
        )

        File(res, "drawable").mkdirs()
        File(design, "svg").listFiles { f -> f.extension == "svg" }!!.sorted().forEach { svg ->
            val root = DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(svg).documentElement
            val box = root.getAttribute("viewBox").split(" ")
            val out = StringBuilder()
            out.append("<vector xmlns:android=\"http://schemas.android.com/apk/res/android\"\n")
            out.append("    android:width=\"${box[2]}dp\" android:height=\"${box[3]}dp\"\n")
            out.append("    android:viewportWidth=\"${box[2]}\" android:viewportHeight=\"${box[3]}\">\n")
            val paths = root.getElementsByTagName("path")
            for (i in 0 until paths.length) {
                val p = paths.item(i) as Element
                out.append("    <path android:pathData=\"${p.getAttribute("d")}\"")
                p.getAttribute("fill").takeIf { it.isNotEmpty() && it != "none" }?.let { out.append(" android:fillColor=\"$it\"") }
                p.getAttribute("stroke").takeIf { it.isNotEmpty() }?.let { out.append(" android:strokeColor=\"$it\"") }
                p.getAttribute("stroke-width").takeIf { it.isNotEmpty() }?.let { out.append(" android:strokeWidth=\"$it\"") }
                p.getAttribute("stroke-linecap").takeIf { it.isNotEmpty() }?.let { out.append(" android:strokeLineCap=\"$it\"") }
                p.getAttribute("stroke-linejoin").takeIf { it.isNotEmpty() }?.let { out.append(" android:strokeLineJoin=\"$it\"") }
                out.append(" />\n")
            }
            out.append("</vector>\n")
            File(res, "drawable/${svg.nameWithoutExtension}.xml").writeText(out.toString())
        }

        @Suppress("UNCHECKED_CAST")
        fun group(name: String, values: Map<String, Any?>, indent: String) = buildString {
            append("${indent}object $name {\n")
            values.forEach { (k, v) -> append("$indent    val $k = ${color(v)}\n") }
            append("$indent}\n")
        }
        @Suppress("UNCHECKED_CAST")
        val colors = tokens["color"] as Map<String, Map<String, Any?>>
        @Suppress("UNCHECKED_CAST")
        val amber = (tokens["accent"] as Map<String, Map<String, Map<String, Any?>>>)["amber"]!!
        @Suppress("UNCHECKED_CAST")
        val radius = tokens["radius"] as Map<String, Any?>
        val code = buildString {
            append("package com.eatscan.app.design\n\nimport androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.unit.dp\n\n")
            append("/** Generated from design/tokens.json. Do not edit. */\nobject Tokens {\n")
            append(group("Light", colors["light"]!!, "    "))
            append(group("Dark", colors["dark"]!!, "    "))
            append(group("AmberLight", amber["light"]!!, "    "))
            append(group("AmberDark", amber["dark"]!!, "    "))
            @Suppress("UNCHECKED_CAST")
            append(group("Mascot", tokens["mascot"] as Map<String, Any?>, "    "))
            radius.forEach { (k, v) -> append("    val radius${k.replaceFirstChar { it.uppercase() }} = $v.dp\n") }
            append("    const val MOTION_MS = ${tokens["motionMs"]}\n}\n")
        }
        File(kt, "com/eatscan/app/design").mkdirs()
        File(kt, "com/eatscan/app/design/Tokens.kt").writeText(code)
    }
}

val designTask = tasks.register<DesignTask>("generateDesign") {
    designDir.set(rootProject.layout.projectDirectory.dir("../design"))
    resDir.set(layout.buildDirectory.dir("generated/design/res"))
    kotlinDir.set(layout.buildDirectory.dir("generated/design/kotlin"))
}

androidComponents {
    onVariants { variant ->
        variant.sources.res?.addGeneratedSourceDirectory(designTask, DesignTask::resDir)
        variant.sources.java?.addGeneratedSourceDirectory(designTask, DesignTask::kotlinDir)
    }
}
