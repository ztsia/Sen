plugins {
    kotlin("jvm") version "2.2.20"
}

group = "io.github.ztsia.sen"
version = "1"

// Java 17 bytecode, as the Android app compiles to, built by whatever JDK 17+ runs Gradle.
java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}
kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

dependencies {
    testImplementation(kotlin("test"))
    // Reads fixtures/parse/golden.json, the template engine's shared test file (B09).
    testImplementation("org.json:json:20250517")
}

tasks.test {
    useJUnitPlatform()
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
