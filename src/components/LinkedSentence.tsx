import { Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { segmentSentence } from "../lib/cross-link";

interface Props {
  sentence: string;
  linkedWords: string[];
  currentWordId: string;
  fromTrail: string;
}

export function LinkedSentence({
  sentence,
  linkedWords,
  currentWordId,
  fromTrail,
}: Props) {
  const router = useRouter();
  const filteredWords = linkedWords.filter((w) => w !== currentWordId);
  const segments = segmentSentence(sentence, filteredWords);

  return (
    <Text style={styles.sentence}>
      {segments.map((seg, i) => {
        if (!seg.linkedTo) {
          return <Text key={i}>{seg.text}</Text>;
        }
        return (
          <Text
            key={i}
            style={styles.link}
            onPress={() =>
              router.push({
                pathname: "/word/[id]",
                params: { id: seg.linkedTo!, from: fromTrail || undefined },
              })
            }
          >
            {seg.text}
          </Text>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  sentence: {
    fontSize: 18,
    lineHeight: 28,
    color: "#1e293b",
  },
  link: {
    color: "#2563eb",
    textDecorationLine: "underline",
  },
});
