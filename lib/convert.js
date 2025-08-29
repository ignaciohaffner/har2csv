import { promises as fs } from 'fs';
import path from 'path';

// ==== CONFIGURABLE ====
const RESPONSE_PREVIEW_LIMIT = 3000; // chars
const ONLY_GRAPHQL = true; // si querés incluir TODO, poné false
// ======================

function csvEscape(s) {
  if (s == null) return "";
  s = String(s);
  if (s.includes('"') || s.includes(",") || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function decodeContent(content) {
  if (!content || typeof content.text !== "string") return "";
  if (content.encoding === "base64") {
    try {
      return Buffer.from(content.text, "base64").toString("utf-8");
    } catch {
      return "";
    }
  }
  return content.text;
}

function guessOpNameFromQuery(query) {
  if (typeof query !== "string") return "";
  const m = query.match(/\b(query|mutation|subscription)\s+([A-Za-z0-9_]+)/);
  return m ? m[2] : "";
}

function guessOpType(query) {
  if (typeof query !== "string") return "";
  const m = query.match(/\b(query|mutation|subscription)\b/);
  return m ? m[1] : "";
}

function stringifySafe(obj) {
  try {
    return JSON.stringify(obj);
  } catch {
    return "";
  }
}

/**
 * Convert HAR file to CSV format
 * @param {string} harPath - Path to the HAR file
 * @param {string} csvPath - Path where the CSV file will be created
 */
export async function convertHarToCsv(harPath, csvPath) {
  try {
    // Read and parse HAR file
    const harContent = await fs.readFile(harPath, 'utf8');
    const har = JSON.parse(harContent);

    // CSV header
    let rows = [
      [
        "startedDateTime",
        "duration_ms",
        "method",
        "url",
        "opType",
        "opName",
        "status",
        "mimeType",
        "variables_json",
        "response_preview",
      ].join(","),
    ];

    for (const entry of har.log.entries) {
      const req = entry.request || {};
      const res = entry.response || {};
      const url = req.url || "";
      const method = req.method || "";
      const started = entry.startedDateTime || "";
      const duration = typeof entry.time === "number" ? entry.time : "";

      if (ONLY_GRAPHQL && !/graphql/i.test(url)) {
        continue; // filtra solo endpoints GraphQL
      }

      // ==== REQUEST BODY (GraphQL) ====
      let bodyJson = null;
      if (req.postData && typeof req.postData.text === "string") {
        try {
          bodyJson = JSON.parse(req.postData.text);
        } catch {}
      }

      // ==== RESPONSE BODY ====
      const mimeType = (res.content && res.content.mimeType) || "";
      let respText = decodeContent(res.content);
      if (respText.length > RESPONSE_PREVIEW_LIMIT) {
        respText = respText.slice(0, RESPONSE_PREVIEW_LIMIT) + "...[truncated]";
      }
      const status = res.status;

      // Soportar batch: bodyJson puede ser array de operaciones
      const ops = [];
      if (Array.isArray(bodyJson)) {
        for (const item of bodyJson) {
          const q = item && item.query;
          const opName =
            item && item.operationName
              ? item.operationName
              : guessOpNameFromQuery(q);
          const opType =
            guessOpType(q) || (item && item.operationName ? "query" : "");
          ops.push({
            opName,
            opType,
            variables: item && item.variables ? item.variables : {},
          });
        }
      } else if (bodyJson && typeof bodyJson === "object") {
        const q = bodyJson.query;
        const opName = bodyJson.operationName || guessOpNameFromQuery(q);
        const opType = guessOpType(q) || (bodyJson.operationName ? "query" : "");
        ops.push({
          opName,
          opType,
          variables: bodyJson.variables || {},
        });
      } else {
        // No GraphQL JSON (igual lo volcamos como fila sin opName)
        ops.push({ opName: "", opType: "", variables: {} });
      }

      // Si la response también es batch (array JSON), tratamos de alinear por índice
      let respParsed = null;
      try {
        respParsed = JSON.parse(respText);
      } catch {}
      const respIsArray = Array.isArray(respParsed);

      ops.forEach((op, idx) => {
        let respPreview = respText;
        if (respIsArray && respParsed[idx] != null) {
          let piece = stringifySafe(respParsed[idx]);
          if (piece.length > RESPONSE_PREVIEW_LIMIT) {
            piece = piece.slice(0, RESPONSE_PREVIEW_LIMIT) + "...[truncated]";
          }
          respPreview = piece;
        }

        rows.push(
          [
            csvEscape(started),
            csvEscape(duration),
            csvEscape(method),
            csvEscape(url),
            csvEscape(op.opType),
            csvEscape(op.opName),
            csvEscape(status),
            csvEscape(mimeType),
            csvEscape(stringifySafe(op.variables)),
            csvEscape(respPreview),
          ].join(",")
        );
      });
    }

    // Ensure output directory exists
    const outputDir = path.dirname(csvPath);
    try {
      await fs.access(outputDir);
    } catch {
      await fs.mkdir(outputDir, { recursive: true });
    }

    // Write CSV file
    await fs.writeFile(csvPath, rows.join("\n"), "utf-8");
    
    const totalRequests = rows.length - 1; // -1 por el header
    console.log(`✅ Processed ${totalRequests} GraphQL requests`);
    
  } catch (error) {
    throw new Error(`Failed to convert HAR to CSV: ${error.message}`);
  }
}