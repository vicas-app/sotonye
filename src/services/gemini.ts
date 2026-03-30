import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface IDCardData {
  name: string;
  matricNumber: string;
  passportBox?: [number, number, number, number]; // [ymin, xmin, ymax, xmax] as percentage
}

export async function processIDCard(frontBase64: string, backBase64: string): Promise<IDCardData> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the provided front and back images of an ID card.
    Extract the following information:
    - Full Name
    - Matriculation Number (also check for a barcode/QR code on the image that might contain this number)
    - The bounding box coordinates of the passport photo on the FRONT image.
    
    Return the data in the specified JSON format.
    For the passportBox, provide [ymin, xmin, ymax, xmax] as integers from 0 to 1000 representing the percentage of the image height and width.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/jpeg", data: frontBase64 } },
          { inlineData: { mimeType: "image/jpeg", data: backBase64 } }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          matricNumber: { type: Type.STRING },
          passportBox: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            minItems: 4,
            maxItems: 4
          }
        },
        required: ["name", "matricNumber"]
      }
    }
  });

  const data = JSON.parse(response.text);
  return {
    name: data.name,
    matricNumber: data.matricNumber,
    passportBox: data.passportBox
  };
}
