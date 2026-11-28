import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { CATEGORY_KEYS, isCategoryKey } from "@/lib/categories";

export const dynamic = "force-dynamic";

const MODELS = ["gemini-3.8-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"];
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const PROMPT = `Eres un asistente contable chileno. Analiza la foto de una boleta, factura o comprobante de un gasto operativo de una empresa familiar de producción de eventos.

Devuelve SOLO el JSON solicitado:
- description: resumen corto (máximo 80 caracteres) en español chileno de los productos o del servicio. Ejemplos: "2 aguas minerales, 3 sándwiches", "Carga combustible Copec", "Arriendo de generador".
- suggestedCategory: una de COMBUSTIBLE, COMIDAS, BEBESTIBLES, PEAJES, MATERIALES, TRANSPORTE, OTROS.
- suggestedSubCategory: si la categoría es COMBUSTIBLE usa exactamente "Bencina" o "Petróleo" según el texto de la boleta. En cualquier otro caso usa null.
- detectedAmount: el total pagado en pesos chilenos (CLP), como entero sin decimales ni puntos. Si no aparece un total legible, usa null. Nunca inventes el monto.

Guías: bencina/diésel/combustible = COMBUSTIBLE; comida preparada = COMIDAS; agua, bebidas, jugos = BEBESTIBLES; tag/peaje = PEAJES; insumos, ferretería, arriendo de equipo = MATERIALES; taxi, bus, flete, estacionamiento = TRANSPORTE.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "La IA no está configurada. Agrega GEMINI_API_KEY en el archivo .env y reinicia el servidor.",
        code: "NO_API_KEY",
      },
      { status: 503 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió ninguna imagen." },
        { status: 400 },
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Formato de imagen no soportado por la IA." },
        { status: 400 },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "La imagen supera los 10 MB." },
        { status: 400 },
      );
    }

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", timeout: 30_000 },
    });

    const payload = {
      contents: [
        {
          inlineData: {
            mimeType: file.type,
            data: base64,
          },
        },
        { text: PROMPT },
      ],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            suggestedCategory: {
              type: Type.STRING,
              enum: [...CATEGORY_KEYS],
            },
            suggestedSubCategory: {
              type: Type.STRING,
              nullable: true,
            },
            detectedAmount: {
              type: Type.INTEGER,
              nullable: true,
            },
          },
          required: [
            "description",
            "suggestedCategory",
            "suggestedSubCategory",
            "detectedAmount",
          ],
          propertyOrdering: [
            "description",
            "suggestedCategory",
            "suggestedSubCategory",
            "detectedAmount",
          ],
        },
      },
    };

    let text: string | undefined;
    for (const model of MODELS) {
      try {
        const response = await ai.models.generateContent({ model, ...payload });
        text = response.text?.trim();
        if (text) break;
      } catch (error) {
        console.error(`Modelo ${model} no disponible:`, error);
      }
    }

    if (!text) {
      return NextResponse.json(
        { error: "La IA no entregó una respuesta. Intenta con otra foto." },
        { status: 502 },
      );
    }

    let parsed: {
      description?: unknown;
      suggestedCategory?: unknown;
      suggestedSubCategory?: unknown;
      detectedAmount?: unknown;
    };
    try {
      parsed = JSON.parse(text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim());
    } catch {
      console.error("Respuesta IA no JSON:", text);
      return NextResponse.json(
        { error: "La IA respondió en un formato inesperado. Intenta nuevamente." },
        { status: 502 },
      );
    }

    const category = isCategoryKey(parsed.suggestedCategory)
      ? parsed.suggestedCategory
      : "OTROS";
    const subCategory =
      category === "COMBUSTIBLE" &&
      (parsed.suggestedSubCategory === "Bencina" ||
        parsed.suggestedSubCategory === "Petróleo")
        ? parsed.suggestedSubCategory
        : null;
    const detectedAmount = Number(parsed.detectedAmount);

    return NextResponse.json({
      description:
        typeof parsed.description === "string"
          ? parsed.description.trim().slice(0, 200)
          : "",
      suggestedCategory: category,
      suggestedSubCategory: subCategory,
      detectedAmount:
        Number.isFinite(detectedAmount) && detectedAmount > 0
          ? Math.round(detectedAmount)
          : null,
    });
  } catch (error) {
    console.error("POST /api/analyze-receipt", error);
    return NextResponse.json(
      {
        error:
          "No se pudo analizar la imagen con IA. Puedes completar el gasto manualmente.",
      },
      { status: 502 },
    );
  }
}
