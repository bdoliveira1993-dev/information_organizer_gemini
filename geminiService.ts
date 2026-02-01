import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedItem } from "./types";

/**
 * Sends the PDF Base64 data to Gemini to extract structured data.
 */
export const extractDataFromPdf = async (
  apiKey: string,
  base64Data: string
): Promise<ExtractedItem[]> => {
  if (!apiKey) {
    throw new Error("API Key is missing.");
  }

  // Initialize the client with the provided key
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Analise este documento PDF (Orçamento/Fatura).
    Seu objetivo é extrair TODOS os itens da tabela de produtos/serviços.
    
    Para cada linha da tabela, extraia:
    - item: Número do item
    - produto: Descrição do produto
    - modelo: Código ou modelo
    - quantidade: Quantidade numérica
    - unidade: UN, M, KG, etc.
    - precoUnitario: Valor unitário
    - precoTotal: Valor total da linha
    - fornecedor: Nome do fornecedor (no cabeçalho)
    - proposta: Número da proposta/cotação (no cabeçalho)
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Data,
            },
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  item: { type: Type.STRING },
                  produto: { type: Type.STRING },
                  modelo: { type: Type.STRING },
                  quantidade: { type: Type.NUMBER }, // Gemini is good at converting this
                  unidade: { type: Type.STRING },
                  precoUnitario: { type: Type.STRING },
                  precoTotal: { type: Type.STRING },
                  fornecedor: { type: Type.STRING },
                  proposta: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    if (!response.text) {
      throw new Error("No text returned from Gemini.");
    }

    const json = JSON.parse(response.text);
    return json.items || [];

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to process PDF with Gemini.");
  }
};