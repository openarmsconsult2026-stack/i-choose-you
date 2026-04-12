/**
 * OCR utilities for card scanning.
 *
 * NOTE: Full on-device OCR via @react-native-ml-kit/text-recognition
 * requires an EAS dev build (not available in Expo Go).
 *
 * Current approach: Camera capture -> user confirms card name -> API search.
 * Future: After EAS build, integrate ML Kit for automatic text recognition.
 */

import { parseCardText, buildSearchQuery, ParsedCardInfo } from './card-parser';

export interface OcrResult {
  rawText: string;
  parsed: ParsedCardInfo;
  searchQuery: string | null;
}

/**
 * Process raw OCR text into a search query.
 * Used when ML Kit OCR is available (EAS dev build).
 */
export function processOcrText(rawText: string): OcrResult {
  const parsed = parseCardText(rawText);
  const searchQuery = buildSearchQuery(parsed);
  return { rawText, parsed, searchQuery };
}
