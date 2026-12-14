# LimpiaReposts

Extensión de Chrome para quitar tus reposts de TikTok en lotes. Gratis, sin límite de uso y sin servidores.

*Chrome extension that removes your own TikTok reposts in paced batches. Free, no servers.*

## Qué hace

- Quita reposts uno a uno desde tu perfil.
- Espera un tiempo aleatorio (1,5 a 4,5 s) antes y después de pasar al siguiente video.
- Hace una pausa de 3 minutos cada 100 reposts.
- Puedes detenerla cuando quieras.

## Instalación

1. Descarga este repositorio (**Code → Download ZIP**) y descomprímelo.
2. Abre `chrome://extensions` y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.

## Uso

1. Abre tu perfil en tiktok.com, pestaña **Reposts**.
2. Abre la extensión y pulsa **Iniciar**.
3. Deja la pestaña abierta mientras trabaja.

## Privacidad

El código no hace ninguna petición de red propia, no recoge datos y no usa servidores. Solo actúa en `www.tiktok.com`.

## Riesgos y limitaciones

- Automatizar acciones puede ir contra los Términos de Servicio de TikTok. Las pausas reducen el ritmo, pero **no garantizan** que tu cuenta no sea limitada o suspendida. Úsala bajo tu responsabilidad.
- Depende del HTML de TikTok: si cambia, puede dejar de funcionar. Los selectores están en `SEL`, al inicio de `content.js`.
- El contador cuenta los clics en "quitar repost"; no confirma que TikTok haya aplicado el cambio.

## Desarrollo

```
node --test
```

Para reportar errores o proponer cambios, lee [CONTRIBUTING.md](CONTRIBUTING.md).

---

Proyecto independiente, sin relación con TikTok, ByteDance ni ClearTok.

Licencia [MIT](LICENSE).
