import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Button, LayoutAnimation, Text, View } from "react-native";

const Stack = createNativeStackNavigator();

function Home() {
  return <Text>Home</Text>;
}

function Second() {
  const navigation = useNavigation();
  return (
    <View style={{ flex: 1, justifyContent: "center" }}>
      <Button
        title="Close"
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          navigation.goBack();
        }}
      />
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer
      initialState={{ routes: [{ name: "home" }, { name: "second" }] }}
    >
      <Stack.Navigator>
        <Stack.Screen name="home" component={Home} />
        <Stack.Screen
          name="second"
          component={Second}
          options={{ presentation: "modal" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
