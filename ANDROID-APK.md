# APK Android — Market Inmobiliario

Identidad estable:
- Aplicación: Market Inmobiliario
- Package ID: `com.barriodigital.marketinmobiliario`
- Sitio cargado: `https://barriodigitaltepic-ui.github.io/MARKET-INMOBILIARIO/`

## Iconos oficiales
El workflow toma `images/icon-512.png` y genera los recursos Android de launcher/splash con Capacitor Assets. También verifica la presencia de `images/icon-192.png`. No usar iconos genéricos.

## Compilación
GitHub Actions → Market Inmobiliario Android APK → Run workflow.
El artefacto debug se genera para instalación de revisión. No es una publicación firmada.

## Firma permanente
Para producir una APK release firmada, configurar estos GitHub Actions Secrets en el repositorio:
- `ANDROID_KEYSTORE_BASE64`: archivo JKS codificado en Base64.
- `KEYSTORE_PASSWORD`: contraseña del almacén.
- `KEY_ALIAS`: alias de la clave.
- `KEY_PASSWORD`: contraseña de la clave.

La misma keystore debe conservarse en un respaldo seguro. No regenerarla entre versiones: Android requiere la misma identidad de firma para actualizar la instalación existente.

No guardar el JKS, contraseñas ni claves privadas en el repositorio.
