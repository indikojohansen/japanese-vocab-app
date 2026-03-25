export interface SentenceSegment {
  text: string;
  linkedTo?: string;
}

export function segmentSentence(
  sentence: string,
  vaultWordIds: string[]
): SentenceSegment[] {
  if (vaultWordIds.length === 0) {
    return [{ text: sentence }];
  }

  const sorted = [...vaultWordIds].sort((a, b) => b.length - a.length);
  const segments: SentenceSegment[] = [];
  let i = 0;

  while (i < sentence.length) {
    let matched = false;

    for (const word of sorted) {
      if (sentence.startsWith(word, i)) {
        segments.push({ text: word, linkedTo: word });
        i += word.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      const last = segments[segments.length - 1];
      if (last && !last.linkedTo) {
        last.text += sentence[i];
      } else {
        segments.push({ text: sentence[i] });
      }
      i++;
    }
  }

  return segments;
}
