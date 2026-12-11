# Script de construcción para FE360 APK
# Ejecutar desde C:\Users\OEM\Documents\RecursoHBFJ26

# 1. Verificar dependencias
Write-Host "Verificando dependencias..." -ForegroundColor Cyan
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    Write-Host "ADVERTENCIA: .NET SDK no encontrado. Es posible que Gradle lo necesite." -ForegroundColor Yellow
}

# 2. Sincronizar Capacitor
Write-Host "Sincronizando proyecto Android..." -ForegroundColor Cyan
npx cap sync android

# 3. Compilar APK en modo debug
Write-Host "Compilando APK debug..." -ForegroundColor Cyan
cd android
.\gradlew.bat assembleDebug

# 4. Mostrar ubicación del APK generado
$apkPath = "android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apkPath) {
    Write-Host "`n=== APK GENERADO EXITOSAMENTE ===" -ForegroundColor Green
    Write-Host "Ruta: $apkPath" -ForegroundColor Green
    Write-Host "Tamaño: $(Get-Item $apkPath | Select-Object -ExpandProperty Length) bytes" -ForegroundColor Green
} else {
    Write-Host "ERROR: No se encontró el APK en $apkPath" -ForegroundColor Red
}
