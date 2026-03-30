import { GoogleGenAI, Type } from "@google/genai";

export interface IDCardData {
  name: string;
  matricNumber: string;
  schoolName: string;
  isValidSchool: boolean;
  passportBox?: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
  rotation?: number; // 0, 90, 180, 270
  aiMetadata?: {
    model: string;
    promptTokens: number;
    responseTokens: number;
    totalTokens: number;
  };
}

// sotonye-3-flash-preview has the highest RPM (15 RPM) on the free version
const SOTONYE_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite-preview",
  "gemini-2.5-flash-latest"
];

export const processIDCard = async (frontBase64: string, backBase64: string): Promise<IDCardData> => {
  const apiKey = process.env.SOTONYE_API_KEY;
  if (!apiKey) {
    throw new Error("SOTONYE_API_KEY is not set in the environment.");
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError: any = null;

  for (const modelName of SOTONYE_MODELS) {
    try {
      console.log(`Attempting ID processing with high-RPM model: ${modelName}`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          {
            parts: [
              {
                text: "Extract the student's full name from the front of the ID card and the matriculation number specifically from the barcode on the back of the ID card. Also, extract the school name from the top of the card. The school name MUST be 'Benson Idahosa University' or 'BIU'. If it is not, set isValidSchool to false. Use the orientation of the school name (which is at the top) to determine the correct rotation angle (0, 90, 180, or 270) needed to make the passport photo upright. Provide the bounding box [ymin, xmin, ymax, xmax] for the student's passport photo on the front of the card. Values for the box should be 0-1000.",
              },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: frontBase64,
                },
              },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: backBase64,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              matricNumber: { type: Type.STRING },
              schoolName: { type: Type.STRING },
              isValidSchool: { type: Type.BOOLEAN },
              passportBox: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                description: "[ymin, xmin, ymax, xmax] normalized 0-1000",
              },
              rotation: {
                type: Type.NUMBER,
                description: "Rotation angle in degrees (0, 90, 180, 270) to make the photo upright",
              },
            },
            required: ["name", "matricNumber", "schoolName", "isValidSchool"],
          },
        },
      });

      if (response.text) {
        const data = JSON.parse(response.text);
        const usage = response.usageMetadata;
        
        return {
          ...data,
          aiMetadata: {
            model: modelName.replace("gemini", "sotonye"),
            promptTokens: usage?.promptTokenCount || 0,
            responseTokens: usage?.candidatesTokenCount || 0,
            totalTokens: usage?.totalTokenCount || 0,
          }
        } as IDCardData;
      }
    } catch (error) {
      console.warn(`Model ${modelName} failed:`, error);
      lastError = error;
      continue; // Try next model
    }
  }

  throw lastError || new Error("All sotonye models failed to process the ID card.");
};
