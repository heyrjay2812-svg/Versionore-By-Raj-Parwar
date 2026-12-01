-keep class com.versionore.player.metadata.** { *; }
-keep class com.versionore.player.motion.** { *; }
-keepclassmembers class * {
    @androidx.annotation.Keep *;
}
