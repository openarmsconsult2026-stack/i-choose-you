import { GoogleGenerativeAI } from '@google/generative-ai';
import { readAsStringAsync } from 'expo-file-system';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

/**
 * Identify a Pokemon card from a photo using Google Gemini Vision.
 * Returns the card name for searching the TCG API.
 */
export async function identifyCard(photoUri: string): Promise<string | null> {
  if (!API_KEY) {
    console.warn('Missing EXPO_PUBLIC_GEMINI_API_KEY');
    return null;
  }

  try {
    // Read image as base64
    const base64 = await readAsStringAsync(photoUri, {
      encoding: 'base64',
    });

    const genAI = new GoogleGenerativeAI(API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64,
        },
      },
      {
        text: `You are a Pokemon card identifier. Look at this photo of a Pokemon card and identify:
1. The Pokemon name (e.g. "Charizard", "Pikachu VMAX")
2. If visible, the set name

Reply with ONLY the Pokemon card name, nothing else. For example: "Charizard ex" or "Pikachu VMAX".
If you cannot identify a Pokemon card in the image, reply with "UNKNOWN".`,
      },
    ]);

    const text = result.response.text().trim();
    if (text === 'UNKNOWN' || text.length === 0) {
      return null;
    }
    return text;
  } catch (error) {
    console.error('Card recognition error:', error);
    return null;
  }
}
