import { useState } from "react";
import { Button, LayoutAnimation, Modal, Text, View } from "react-native";

export default function App() {
  const [open, setOpen] = useState(true);
  return (
    <View style={{ flex: 1, justifyContent: "center" }}>
      <Text>Home</Text>
      {open && (
        <Modal visible>
          <View style={{ flex: 1, justifyContent: "center" }}>
            <Button
              title="Close"
              onPress={() => {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut,
                );
                setOpen(false);
              }}
            />
          </View>
        </Modal>
      )}
    </View>
  );
}
