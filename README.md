# Catálogo de juguetes

Los datos se guardan en una Google Sheet, las fotos en tu Google Drive y la página se publica en Vercel.

## 1. Preparar la hoja (una sola vez)

Usa de preferencia una cuenta de Gmail personal. Algunas cuentas de empresa no dejan compartir las fotos.

1. Crea una hoja nueva en https://sheets.new y ponle un nombre, por ejemplo "Juguetería".
2. En el menú: **Extensiones > Apps Script**.
3. Borra lo que aparece, pega todo el contenido de `apps-script/Code.gs` y guarda.
4. Arriba, elige la función **instalar** y toca **Ejecutar**. Google pedirá permiso para usar la hoja y Drive. Si sale "Google no verificó esta app", entra en **Configuración avanzada** y continúa (el script es tuyo).
5. En el engranaje **Configuración del proyecto**, baja a **Propiedades de la secuencia de comandos** y agrega una propiedad llamada `CLAVE`. El valor es la clave con la que el vendedor entrará a la tienda. Usa una larga y que no uses en otro lado.

## 2. Publicar el script

1. **Implementar > Nueva implementación**.
2. En el engranaje elige **Aplicación web**.
3. **Ejecutar como:** tú. **Quién tiene acceso:** Cualquier usuario.
4. Toca **Implementar** y copia la dirección que termina en `/exec`.

## 3. Conectar la página

1. En GitHub abre `config.js`, toca el lápiz y pega la dirección entre las comillas.
2. Guarda con **Commit changes**.

## 4. Vercel

1. **Add New > Project** y elige el repositorio `jugueteria`.
2. No cambies nada (Framework: Other). Toca **Deploy**.

## Uso

- El vendedor entra con el botón **Soy el vendedor**, al final de la página, y escribe su clave.
- Primero completa **Mi tienda** con el nombre y el WhatsApp con código de país (51...).
- El link de Vercel es el que se envía a los clientes.

## Si cambias el script más adelante

Pega el código nuevo y ve a **Implementar > Administrar implementaciones > lápiz > Versión: Nueva versión**. Así la dirección no cambia.
