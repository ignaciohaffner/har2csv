# HAR to CSV Converter

Un CLI simple para convertir archivos HAR (HTTP Archive) a formato CSV, especialmente diseñado para extraer requests GraphQL con sus respuestas.

## Instalación

### Instalación Global

Para instalar el CLI globalmente desde el directorio del proyecto:

```bash
npm install -g .
```

O si tienes el paquete publicado en npm:

```bash
npm install -g har2csv
```

## Uso

Una vez instalado globalmente, simplemente ejecuta:

```bash
har2csv
```

### Comportamiento del CLI

1. **Ubicación del archivo HAR**: El CLI busca el archivo HAR llamado `captura.har` en el directorio actual (donde ejecutes el comando)
2. **Archivo de salida**: Genera automáticamente `graphql_requests_with_responses.csv` en el mismo directorio
3. **Apertura automática**: Al finalizar, abre el archivo CSV con la aplicación predeterminada del sistema

### Requisitos

- **Node.js** versión 14.0.0 o superior
- El archivo HAR debe existir como `captura.har` en el directorio donde ejecutes el comando

## Estructura del Proyecto

```
har2csv/
├── bin/
│   └── har2csv.js      # Punto de entrada del CLI
├── lib/
│   └── convert.js      # Lógica de conversión HAR → CSV
├── package.json        # Configuración del paquete
└── README.md          # Este archivo
```

## Formato del CSV

El archivo CSV generado incluye las siguientes columnas:

- **Timestamp**: Fecha y hora de la request
- **Method**: Método HTTP (GET, POST, etc.)
- **URL**: URL completa de la request
- **Status**: Código de estado HTTP de la respuesta
- **Response Time (ms)**: Tiempo de respuesta en milisegundos
- **Request Size (bytes)**: Tamaño de la request en bytes
- **Response Size (bytes)**: Tamaño de la respuesta en bytes
- **Request Headers**: Headers de la request en formato JSON
- **Request Body**: Cuerpo de la request
- **Response Headers**: Headers de la respuesta en formato JSON
- **Response Body**: Cuerpo de la respuesta

## Filtrado

El CLI filtra automáticamente las requests que cumplan alguna de estas condiciones:

- URL contiene `graphql` o `/graphql`
- El cuerpo de la request contiene `query` o `mutation`
- Content-Type es `application/json`

## Compatibilidad

- ✅ **Windows**: Usa `start` para abrir el archivo
- ✅ **macOS**: Usa `open` para abrir el archivo
- ✅ **Linux**: Usa `xdg-open` para abrir el archivo

## Desarrollo

### Instalación para desarrollo

```bash
git clone <repository-url>
cd har2csv
npm install
```

### Ejecutar localmente

```bash
node bin/har2csv.js
```

## Licencia

MIT