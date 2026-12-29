import { Pressable, Text } from "react-native";
import { log } from "src/log";
import { styles } from "src/styles";

export const Button = ({
  isChosen = false,
  onPress,
  title,
}: {
  title: string;
  onPress: () => void;
  isChosen?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: isChosen }}
    style={[styles.button, isChosen && styles.chosen]}
    onPress={() => {
      log(`tap: ${title}`);
      onPress();
    }}
  >
    <Text style={styles.text}>{title}</Text>
  </Pressable>
);
