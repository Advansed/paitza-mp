# Общие правила для Capacitor и плагинов
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Сохранение классов Capacitor
-keep class com.getcapacitor.** { *; }
-keep class com.getcapacitor.plugin.** { *; }

# Если используются сторонние библиотеки или сериализация (например, Gson / Jackson / Retrofit)
# -keep class com.yourpackage.models.** { *; }

# Сохранение логов/отладки (по желанию)
-keepattributes SourceFile,LineNumberTable