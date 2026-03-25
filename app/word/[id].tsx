import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useVault } from "../../src/lib/VaultContext";
import { LinkedSentence } from "../../src/components/LinkedSentence";

export default function WordDetailScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { getEntry, allWordIds } = useVault();
  const router = useRouter();

  const entry = getEntry(id);
  const fromTrail = from || "";
  const trailWords = fromTrail ? fromTrail.split(",").filter(Boolean) : [];

  if (!entry) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Word not found: {id}</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const liveLinkedWords = allWordIds.filter(
    (w) => w !== entry.id && entry.example.ja.includes(w)
  );

  const handleBack = () => {
    if (trailWords.length > 0) {
      const prevWord = trailWords[trailWords.length - 1];
      const prevTrail = trailWords.slice(0, -1).join(",");
      router.push({
        pathname: "/word/[id]",
        params: { id: prevWord, from: prevTrail || undefined },
      });
    } else {
      router.push("/");
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: entry.id,
          headerLeft: () => (
            <Pressable onPress={handleBack} style={styles.headerBack}>
              <Text style={styles.headerBackText}>
                {trailWords.length > 0
                  ? `\u2190 ${trailWords[trailWords.length - 1]}`
                  : "\u2190 Vault"}
              </Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {trailWords.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.breadcrumbContainer}
          >
            <Pressable onPress={() => router.push("/")}>
              <Text style={styles.breadcrumbItem}>Vault</Text>
            </Pressable>
            {trailWords.map((word, i) => (
              <View key={i} style={styles.breadcrumbRow}>
                <Text style={styles.breadcrumbSep}>{"\u203A"}</Text>
                <Pressable
                  onPress={() => {
                    const trail = trailWords.slice(0, i).join(",");
                    router.push({
                      pathname: "/word/[id]",
                      params: { id: word, from: trail || undefined },
                    });
                  }}
                >
                  <Text style={styles.breadcrumbItem}>{word}</Text>
                </Pressable>
              </View>
            ))}
            <Text style={styles.breadcrumbSep}>{"\u203A"}</Text>
            <Text style={styles.breadcrumbCurrent}>{entry.id}</Text>
          </ScrollView>
        )}

        <View style={styles.card}>
          <Text style={styles.kanji}>{entry.id}</Text>
          <Text style={styles.reading}>{entry.reading}</Text>
          <Text style={styles.meaning}>{entry.meaning}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>EXAMPLE</Text>
          <LinkedSentence
            sentence={entry.example.ja}
            linkedWords={liveLinkedWords}
            currentWordId={entry.id}
            fromTrail={fromTrail ? `${fromTrail},${entry.id}` : entry.id}
          />
          <Text style={styles.translation}>{entry.example.en}</Text>

          {entry.tags.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.tagRow}>
                {entry.tags.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  content: { padding: 16 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  notFound: { fontSize: 18, color: "#64748b", marginBottom: 12 },
  backLink: { fontSize: 16, color: "#2563eb" },
  headerBack: { marginRight: 16 },
  headerBackText: { fontSize: 16, color: "#2563eb" },
  breadcrumbContainer: { marginBottom: 12 },
  breadcrumbRow: { flexDirection: "row", alignItems: "center" },
  breadcrumbItem: { fontSize: 14, color: "#2563eb" },
  breadcrumbSep: { fontSize: 14, color: "#94a3b8", marginHorizontal: 6 },
  breadcrumbCurrent: { fontSize: 14, color: "#1e293b", fontWeight: "600" },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    padding: 24,
  },
  kanji: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  reading: { fontSize: 18, color: "#64748b", marginBottom: 2 },
  meaning: { fontSize: 18, color: "#475569", marginBottom: 16 },
  divider: { height: 1, backgroundColor: "#f1f5f9", marginVertical: 16 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94a3b8",
    letterSpacing: 1,
    marginBottom: 10,
  },
  translation: {
    fontSize: 15,
    color: "#64748b",
    marginTop: 8,
    lineHeight: 22,
  },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  tagText: { fontSize: 12, color: "#64748b" },
});
