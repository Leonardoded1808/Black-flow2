import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Ensure Gemini handles API key gracefully at runtime initialization
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
} catch (e) {
  console.error("Failed to initialize GoogleGenAI", e);
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// API routes FIRST
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/extract-invoice", async (req, res) => {
  if (!ai) {
    return res.status(500).json({ error: "GEMINI_API_KEY environment variable is required" });
  }

  try {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const prompt = `
      You are an expert accountant system. Extract the key details from this invoice/receipt image to populate an accounting entry.
      Return ONLY a JSON object with the following fields:
      - date: YYYY-MM-DD
      - description: A brief description of the expense or income (datos)
      - amount: The numerical total amount. Use period as decimal separator.
      - currency: Determine the currency (e.g., 'USD', 'Bs', 'EUR').
      - type: 'expense' (egreso) or 'income' (ingreso). Typically, receipts are expenses. Invoices could be income if it's the user billing someone. Make your best judgment, default to 'expense'.
      - documentNumber: The invoice or receipt number.
      - notes: Any important extra details, taxes, or vendor info.
      If unable to infer a field, output null for it. Ensure the response is valid JSON.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: imageBase64.split(",")[1] || imageBase64,
                mimeType: mimeType || "image/jpeg",
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const outputText = response.text;
    res.json({ data: JSON.parse(outputText || "{}") });
  } catch (error: any) {
    console.error("Error extracting invoice:", error);
    if (error?.status === 429 || error?.message?.includes("Quota exceeded")) {
      return res.status(429).json({ error: "Límite de cuota de IA excedido. Por favor intenta de nuevo más tarde." });
    }
    res.status(500).json({ error: "No se pudo procesar la imagen." });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Support Express v4 style
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
