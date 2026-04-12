/**
 * Parse OCR text from a Pokemon card photo to extract identifying info.
 * Pokemon cards typically have: card name, HP, set symbol, card number (e.g., "123/456" or "SV001")
 */

export interface ParsedCardInfo {
  name: string | null;
  setNumber: string | null; // e.g., "123/456" or "SV001"
  hp: string | null;
}

export function parseCardText(ocrText: string): ParsedCardInfo {
  const lines = ocrText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let name: string | null = null;
  let setNumber: string | null = null;
  let hp: string | null = null;

  // Look for set number pattern: digits/digits or alphanumeric codes like SV049, TG15
  const setNumberRegex = /\b(\d{1,3}\s*\/\s*\d{1,3})\b/;
  const altSetRegex = /\b([A-Z]{1,3}\d{2,4})\b/;

  for (const line of lines) {
    // Set number: "123/456"
    const setMatch = line.match(setNumberRegex);
    if (setMatch && !setNumber) {
      setNumber = setMatch[1].replace(/\s/g, '');
    }

    // Alt set number: "SV049", "TG15"
    if (!setNumber) {
      const altMatch = line.match(altSetRegex);
      if (altMatch) {
        setNumber = altMatch[1];
      }
    }

    // HP: "HP 230" or "230 HP"
    const hpMatch = line.match(/(?:HP\s*(\d+)|(\d+)\s*HP)/i);
    if (hpMatch && !hp) {
      hp = hpMatch[1] || hpMatch[2];
    }

    // Name: typically the first prominent text line (not HP, not number)
    if (
      !name &&
      line.length > 2 &&
      !line.match(/^\d/) &&
      !line.match(/^HP/i) &&
      !line.match(/^©/)
    ) {
      name = line;
    }
  }

  return { name, setNumber, hp };
}

/**
 * Build a Pokemon TCG API query from parsed card info
 */
export function buildSearchQuery(parsed: ParsedCardInfo): string | null {
  if (parsed.setNumber) {
    // If we have a set number like "123/456", search by number
    const cleanNumber = parsed.setNumber.split('/')[0];
    return cleanNumber;
  }
  if (parsed.name) {
    return parsed.name;
  }
  return null;
}
