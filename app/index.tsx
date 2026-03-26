import { useState, useMemo, useCallback } from "react";
import {
  View,
  FlatList,
  TextInput,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useVault } from "../src/lib/VaultContext";
import { VaultIndexEntry } from "../src/lib/types";

type SortMode = "recent" | "reading";
type FilterMode = "all" | "recent";

export default function HomeScreen() {
  const { index, isLoading, isSyncing, lastSyncedAt, sync } = useVault();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");

  const filtered = useMemo(() => {
    let items = [...index];

    if (filterMode === "recent") {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      items = items.filter((e) => new Date(e.createdAt).getTime() > weekAgo);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (e) =>
          e.id.includes(q) ||
          e.reading.includes(q) ||
          e.meaning.toLowerCase().includes(q)
      );
    }

    if (sortMode === "recent") {
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      items.sort((a, b) => a.reading.localeCompare(b.reading, "ja"));
    }

    return items;
  }, [index, search, sortMode, filterMode]);

  const onRefresh = useCallback(async () => {
    const result = await sync();
    if (result.success) {
      Alert.alert("Synced", `${result.totalWords} words (${result.newWords} new)`);
    } else {
      Alert.alert("Sync failed", result.error || "Unknown error");
    }
  }, [sync]);

  const renderCard = useCallback(
    ({ item }: { item: VaultIndexEntry }) => (
      <Pressable
        style={styles.card}
        onPress={() =>
          router.push({
            pathname: "/word/[id]",
            params: { id: item.id },
          })
        }
      >
        <Text style={styles.cardKanji}>{item.id}</Text>
        <Text style={styles.cardReading}>{item.reading}</Text>
        <Text style={styles.cardMeaning} numberOfLines={1}>
          {item.meaning}
        </Text>
      </Pressable>
    ),
    [router]
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#64748b" />
        <Text style={styles.loadingText}>Loading vault...</Text>
      </View>
    );
  }

  if (index.length === 0 && !isSyncing) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.center}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={onRefresh}
            tintColor="#64748b"
          />
        }
      >
        <Text style={styles.emptyTitle}>No words yet</Text>
        <Text style={styles.emptyText}>Pull down to sync from GitHub</Text>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search kanji, reading, or meaning..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
      />

      <View style={styles.filterRow}>
        <View style={styles.filterGroup}>
          <Pressable
            style={[
              styles.filterButton,
              filterMode === "all" && styles.filterButtonActive,
            ]}
            onPress={() => setFilterMode("all")}
          >
            <Text
              style={[
                styles.filterText,
                filterMode === "all" && styles.filterTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.filterButton,
              filterMode === "recent" && styles.filterButtonActive,
            ]}
            onPress={() => setFilterMode("recent")}
          >
            <Text
              style={[
                styles.filterText,
                filterMode === "recent" && styles.filterTextActive,
              ]}
            >
              Recent
            </Text>
          </Pressable>
        </View>

        <View style={styles.filterGroup}>
          <Pressable
            style={[
              styles.filterButton,
              sortMode === "recent" && styles.filterButtonActive,
            ]}
            onPress={() => setSortMode("recent")}
          >
            <Text
              style={[
                styles.filterText,
                sortMode === "recent" && styles.filterTextActive,
              ]}
            >
              Newest
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.filterButton,
              sortMode === "reading" && styles.filterButtonActive,
            ]}
            onPress={() => setSortMode("reading")}
          >
            <Text
              style={[
                styles.filterText,
                sortMode === "reading" && styles.filterTextActive,
              ]}
            >
              A-Z
            </Text>
          </Pressable>
        </View>
      </View>

      <Pressable
        style={styles.reviewButton}
        onPress={() => router.push("/review")}
      >
        <Text style={styles.reviewButtonText}>Review ({index.length} words)</Text>
      </Pressable>

      {lastSyncedAt && (
        <Text style={styles.syncInfo}>
          {isSyncing
            ? "Syncing..."
            : `Last synced: ${new Date(lastSyncedAt).toLocaleDateString()}`}
        </Text>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={onRefresh}
            tintColor="#64748b"
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matches found</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 24,
  },
  loadingText: { marginTop: 12, color: "#64748b", fontSize: 16 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 8,
  },
  emptyText: { color: "#64748b", fontSize: 16, textAlign: "center" },
  searchInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    fontSize: 16,
    color: "#1e293b",
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
  },
  filterGroup: { flexDirection: "row", gap: 6 },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#e2e8f0",
  },
  filterButtonActive: { backgroundColor: "#1e293b" },
  filterText: { fontSize: 13, color: "#64748b", fontWeight: "500" },
  filterTextActive: { color: "#ffffff" },
  syncInfo: {
    color: "#94a3b8",
    fontSize: 12,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 2,
  },
  list: { padding: 12 },
  row: { gap: 10 },
  card: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardKanji: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 4,
  },
  cardReading: { fontSize: 14, color: "#64748b", marginBottom: 2 },
  cardMeaning: { fontSize: 13, color: "#475569" },
  reviewButton: {
    backgroundColor: "#1e293b",
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  reviewButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
