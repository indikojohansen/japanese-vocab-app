import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { useVault } from "../src/lib/VaultContext";
import { VaultIndexEntry, ReviewStore } from "../src/lib/types";
import { readReviewData, recordReview } from "../src/lib/review-storage";
import { buildReviewQueue } from "../src/lib/review-queue";
import { SwipeCard } from "../src/components/SwipeCard";

export default function ReviewScreen() {
  const { index, getEntry, allWordIds } = useVault();
  const router = useRouter();

  const [queue, setQueue] = useState<VaultIndexEntry[]>([]);
  const [reviewData, setReviewData] = useState<ReviewStore>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [knownCount, setKnownCount] = useState(0);
  const [unknownCount, setUnknownCount] = useState(0);
  const [cardKey, setCardKey] = useState(0);

  useEffect(() => {
    (async () => {
      const data = await readReviewData();
      setReviewData(data);
      const q = buildReviewQueue(index, data);
      setQueue(q);
      setLoading(false);
    })();
  }, [index]);

  const handleSwipe = useCallback(
    async (direction: "left" | "right") => {
      const word = queue[currentIndex];
      if (!word) return;

      const known = direction === "right";
      if (known) {
        setKnownCount((c) => c + 1);
      } else {
        setUnknownCount((c) => c + 1);
      }

      const updatedData = await recordReview(word.id, known);
      setReviewData(updatedData);
      setCurrentIndex((i) => i + 1);
      setCardKey((k) => k + 1);
    },
    [queue, currentIndex]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#64748b" />
      </View>
    );
  }

  if (queue.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>No words to review</Text>
        <Text style={styles.emptyText}>Sync some words first</Text>
      </View>
    );
  }

  // Session complete
  if (currentIndex >= queue.length) {
    const total = knownCount + unknownCount;
    return (
      <View style={styles.center}>
        <Text style={styles.doneTitle}>Session Complete</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{knownCount}</Text>
            <Text style={styles.statLabel}>Known</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: "#ef4444" }]}>
              {unknownCount}
            </Text>
            <Text style={styles.statLabel}>To Review</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>
        <Pressable
          style={styles.againButton}
          onPress={() => {
            setCurrentIndex(0);
            setKnownCount(0);
            setUnknownCount(0);
            setCardKey((k) => k + 1);
            setLoading(true);
            readReviewData().then((data) => {
              setQueue(buildReviewQueue(index, data));
              setLoading(false);
            });
          }}
        >
          <Text style={styles.againButtonText}>Review Again</Text>
        </Pressable>
        <Pressable style={styles.homeButton} onPress={() => router.push("/")}>
          <Text style={styles.homeButtonText}>Back to Vault</Text>
        </Pressable>
      </View>
    );
  }

  const currentWord = queue[currentIndex];

  return (
    <View style={styles.container}>
      {/* Progress */}
      <Text style={styles.progress}>
        {currentIndex + 1} / {queue.length}
      </Text>

      {/* Card */}
      <View style={styles.cardArea}>
        <SwipeCard
          key={cardKey}
          entry={currentWord}
          getFullEntry={getEntry}
          onSwipe={handleSwipe}
          allWordIds={allWordIds}
          strength={reviewData[currentWord.id]?.strength ?? 0}
        />
      </View>

      {/* Action buttons */}
      <View style={styles.buttonRow}>
        <Pressable
          style={[styles.actionButton, styles.dontKnowButton]}
          onPress={() => handleSwipe("left")}
        >
          <Text style={styles.dontKnowButtonText}>Don't Know</Text>
        </Pressable>
        <Pressable
          style={[styles.actionButton, styles.knowButton]}
          onPress={() => handleSwipe("right")}
        >
          <Text style={styles.knowButtonText}>Know</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 24,
  },
  progress: {
    textAlign: "center",
    fontSize: 16,
    color: "#94a3b8",
    marginTop: 16,
    fontWeight: "500",
  },
  cardArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  dontKnowButton: {
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fca5a5",
  },
  knowButton: {
    backgroundColor: "#dcfce7",
    borderWidth: 1,
    borderColor: "#86efac",
  },
  dontKnowButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#dc2626",
  },
  knowButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#16a34a",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 8,
  },
  emptyText: {
    color: "#64748b",
    fontSize: 16,
  },
  doneTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 32,
  },
  statBox: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#22c55e",
  },
  statLabel: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 4,
  },
  againButton: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  againButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  homeButton: {
    paddingHorizontal: 32,
    paddingVertical: 14,
  },
  homeButtonText: {
    color: "#2563eb",
    fontSize: 16,
  },
});
