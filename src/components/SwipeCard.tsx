import { useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  Text,
  View,
  StyleSheet,
  Dimensions,
} from "react-native";
import { VaultIndexEntry, WordEntry } from "../lib/types";
import { LinkedSentence } from "./LinkedSentence";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SWIPE_THRESHOLD = 120;

interface Props {
  entry: VaultIndexEntry;
  getFullEntry: (id: string) => WordEntry | null;
  onSwipe: (direction: "left" | "right") => void;
  allWordIds: string[];
  strength: number;
}

export function SwipeCard({ entry, getFullEntry, onSwipe, allWordIds, strength }: Props) {
  const panX = useRef(new Animated.Value(0)).current;
  const [flipped, setFlipped] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const swiping = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 10,
      onPanResponderMove: (_, gs) => {
        panX.setValue(gs.dx);
      },
      onPanResponderRelease: (_, gs) => {
        if (swiping.current) return;

        if (gs.dx > SWIPE_THRESHOLD) {
          swiping.current = true;
          Animated.timing(panX, {
            toValue: SCREEN_WIDTH + 100,
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            onSwipe("right");
            resetCard();
          });
        } else if (gs.dx < -SWIPE_THRESHOLD) {
          swiping.current = true;
          Animated.timing(panX, {
            toValue: -SCREEN_WIDTH - 100,
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            onSwipe("left");
            resetCard();
          });
        } else {
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            friction: 5,
          }).start();
        }
      },
    })
  ).current;

  const resetCard = () => {
    panX.setValue(0);
    flipAnim.setValue(0);
    setFlipped(false);
    swiping.current = false;
  };

  const toggleFlip = () => {
    Animated.spring(flipAnim, {
      toValue: flipped ? 0 : 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
    setFlipped(!flipped);
  };

  const rotate = panX.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ["-15deg", "0deg", "15deg"],
  });

  const knowOpacity = panX.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const dontKnowOpacity = panX.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  const fullEntry = getFullEntry(entry.id);
  const linkedWords = fullEntry
    ? allWordIds.filter(
        (w) => w !== entry.id && fullEntry.example.ja.includes(w)
      )
    : [];

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.cardWrapper,
        {
          transform: [{ translateX: panX }, { rotate }],
        },
      ]}
    >
      {/* Know overlay */}
      <Animated.View style={[styles.overlay, styles.knowOverlay, { opacity: knowOpacity }]}>
        <Text style={styles.overlayText}>KNOW</Text>
      </Animated.View>

      {/* Don't know overlay */}
      <Animated.View style={[styles.overlay, styles.dontKnowOverlay, { opacity: dontKnowOpacity }]}>
        <Text style={styles.overlayTextRed}>DON'T KNOW</Text>
      </Animated.View>

      {/* Front face */}
      <Animated.View
        style={[
          styles.card,
          styles.cardFace,
          {
            transform: [{ perspective: 1000 }, { rotateY: frontRotateY }],
            backfaceVisibility: "hidden",
          },
        ]}
      >
        <Pressable onPress={toggleFlip} style={styles.cardContent}>
          <Text style={styles.kanji}>{entry.id}</Text>
          <Text style={styles.hint}>tap to flip</Text>
        </Pressable>
      </Animated.View>

      {/* Back face */}
      <Animated.View
        style={[
          styles.card,
          styles.cardFace,
          styles.cardBack,
          {
            transform: [{ perspective: 1000 }, { rotateY: backRotateY }],
            backfaceVisibility: "hidden",
          },
        ]}
      >
        <Pressable onPress={toggleFlip} style={styles.cardContent}>
          <Text style={styles.reading}>{entry.reading}</Text>
          <Text style={styles.meaning}>{entry.meaning}</Text>
          {fullEntry && (
            <View style={styles.exampleSection}>
              <View style={styles.divider} />
              <LinkedSentence
                sentence={fullEntry.example.ja}
                linkedWords={linkedWords}
                currentWordId={entry.id}
                fromTrail=""
              />
              <Text style={styles.translation}>{fullEntry.example.en}</Text>
            </View>
          )}
          <View style={styles.strengthBadge}>
            <Text style={styles.strengthLabel}>Strength</Text>
            <Text
              style={[
                styles.strengthValue,
                { color: strength > 0 ? "#22c55e" : strength < 0 ? "#ef4444" : "#94a3b8" },
              ]}
            >
              {strength > 0 ? `+${strength}` : strength}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    width: SCREEN_WIDTH - 40,
    height: 420,
    alignSelf: "center",
  },
  card: {
    width: "100%",
    height: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardFace: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  cardBack: {
    // same position, flipped via transform
  },
  cardContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  overlay: {
    position: "absolute",
    top: 20,
    zIndex: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 3,
  },
  knowOverlay: {
    right: 20,
    borderColor: "#22c55e",
    backgroundColor: "rgba(34, 197, 94, 0.1)",
  },
  dontKnowOverlay: {
    left: 20,
    borderColor: "#ef4444",
    backgroundColor: "rgba(239, 68, 68, 0.1)",
  },
  overlayText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#22c55e",
  },
  overlayTextRed: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#ef4444",
  },
  kanji: {
    fontSize: 72,
    fontWeight: "bold",
    color: "#1e293b",
  },
  hint: {
    marginTop: 16,
    fontSize: 14,
    color: "#94a3b8",
  },
  reading: {
    fontSize: 28,
    color: "#64748b",
    marginBottom: 8,
  },
  meaning: {
    fontSize: 22,
    fontWeight: "600",
    color: "#1e293b",
    textAlign: "center",
    marginBottom: 8,
  },
  exampleSection: {
    width: "100%",
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  translation: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 8,
    lineHeight: 20,
  },
  strengthBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  strengthLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  strengthValue: {
    fontSize: 16,
    fontWeight: "bold",
  },
});
