# Jaydev Namkeens — Hardened Android R8/ProGuard Rules (Anti-Reverse-Engineering)
-optimizationpasses 5
-allowaccessmodification
-repackageclasses 'jn'
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Strip all Android Log.* calls from production release APKs/AABs
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
    public static int w(...);
    public static int e(...);
}

# Keep React Native / Hermes / New Architecture / TurboModules
-keep,allowobfuscation @interface com.facebook.proguard.annotations.DoNotStrip
-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keepclassmembers class * {
    @com.facebook.proguard.annotations.DoNotStrip *;
}
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# Keep Realm, MMKV, Firebase, Notifee, Google Sign-In, Biometric Prompt
-keep class io.realm.** { *; }
-keep class com.mrousavy.mmkv.** { *; }
-keep class app.notifee.core.** { *; }
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.auth.** { *; }
-keep class androidx.biometric.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
