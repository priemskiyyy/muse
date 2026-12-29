import { usePrompt } from "@priemskiyyy/muse-react";
import type { PromptName } from "@priemskiyyy/muse-react";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { Button } from "src/Button";
import { describeState, readText } from "src/describeState";
import { log } from "src/log";
import { styles } from "src/styles";

export const Answer = ({ name }: { name: PromptName }) => {
  const { ask, state, stop } = usePrompt(name);
  const line = `${name}: ${describeState(state)}`;

  useEffect(() => {
    log(line);
  }, [line]);

  return (
    <>
      <View style={styles.row}>
        <Button title="Ask" onPress={() => ask({})} />
        <Button title="Stop" onPress={stop} />
      </View>
      <Text style={styles.state}>{line}</Text>
      <Text style={styles.text}>{readText(state)}</Text>
    </>
  );
};
