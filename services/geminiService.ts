import { GoogleGenAI, Type } from "@google/genai";
import { RecipeResult, Language } from "../types";
import { TRANSLATIONS } from "../constants";

const initGenAI = () => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY is not set. AI features will not work.");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateRecipeFromVeggies = async (ingredients: string[], language: Language): Promise<RecipeResult | null> => {
  const ai = initGenAI();
  const t = TRANSLATIONS[language];

  if (!ai) return null;

  if (ingredients.length === 0) {
    return {
      dishName: t.emptyPlate,
      description: t.emptyDesc,
      ingredientsUsed: []
    };
  }

  // Deduplicate ingredients
  const uniqueIngredients = Array.from(new Set(ingredients));
  const langPrompt = language === 'TH' ? 'Thai language' : 'English language';

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Create a fun or delicious Thai dish name and a short 1-sentence description using these ingredients: ${uniqueIngredients.join(", ")}. If the mix is weird, make a funny name. The output MUST be in ${langPrompt}.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dishName: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredientsUsed: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as RecipeResult;
    }
    return null;

  } catch (error) {
    console.error("Error generating recipe:", error);
    return {
      dishName: t.mysteryStew,
      description: t.mysteryDesc,
      ingredientsUsed: uniqueIngredients
    };
  }
};