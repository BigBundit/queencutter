import { GoogleGenAI, Type } from "@google/genai";
import { GenerationResult, Language } from "../types";
import { TRANSLATIONS } from "../constants";

const initGenAI = () => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY is not set. AI features will not work.");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateRecipeFromVeggies = async (items: string[], language: Language): Promise<GenerationResult | null> => {
  const ai = initGenAI();
  const t = TRANSLATIONS[language];

  if (!ai) return null;

  if (items.length === 0) {
    return {
      title: t.emptyPlate,
      description: t.emptyDesc,
      items: []
    };
  }

  // Deduplicate items
  const uniqueItems = Array.from(new Set(items));
  const langPrompt = language === 'TH' ? 'Thai language' : 'English language';

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Create a creative "BBQ Skewer Menu Name" or "Mixed Grill Dish" and a 1-sentence appetizing description based on these ingredients: ${uniqueItems.join(", ")}. The output MUST be in ${langPrompt}.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GenerationResult;
    }
    return null;

  } catch (error) {
    console.error("Error generating theme:", error);
    return {
      title: t.mysteryStew,
      description: t.mysteryDesc,
      items: uniqueItems
    };
  }
};