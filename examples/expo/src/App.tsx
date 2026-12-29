import { MuseProvider } from "@priemskiyyy/muse-react";
import type { PromptName } from "@priemskiyyy/muse-react";
import { useEffect, useState } from "react";
import { AppState, ScrollView, Text, View } from "react-native";
import { Answer } from "src/Answer";
import { Button } from "src/Button";
import { log } from "src/log";
import { muse } from "src/muse";
import { styles } from "src/styles";

const NAMES: PromptName[] = ["story", "broken", "silent", "kept"];

export const App = () => {
  const [name, setName] = useState<PromptName>("story");
  const [isAway, setIsAway] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      log(`app: ${state}`);
    });

    return () => subscription.remove();
  }, []);

  return (
    <MuseProvider muse={muse}>
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        {isAway ? (
          <>
            <Text style={styles.state}>Another screen</Text>
            <Button title="Back" onPress={() => setIsAway(false)} />
          </>
        ) : (
          <>
            <View style={styles.row}>
              {NAMES.map((one) => (
                <Button
                  key={one}
                  title={one}
                  isChosen={one === name}
                  onPress={() => setName(one)}
                />
              ))}
            </View>
            <Answer key={name} name={name} />
            <Button title="Leave" onPress={() => setIsAway(true)} />
          </>
        )}
      </ScrollView>
    </MuseProvider>
  );
};
