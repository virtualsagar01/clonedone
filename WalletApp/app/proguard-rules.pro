# Keep Kotlinx Serialization models
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keepclasseswithmembers class kotlinx.serialization.json.** { kotlinx.serialization.KSerializer serializer(...); }
-keep,includedescriptorclasses class com.placeholder.wallet.**$$serializer { *; }
-keepclassmembers class com.placeholder.wallet.** {
    *** Companion;
}
-keepclasseswithmembers class com.placeholder.wallet.** {
    kotlinx.serialization.KSerializer serializer(...);
}
