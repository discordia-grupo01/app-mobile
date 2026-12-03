import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { useThemeColors } from "../../../theme/theme-context";

/** Lista de mensajes directos sin conversaciones todavia. */
export function DmListEmpty() {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center gap-3 px-6">
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-surface-input">
        <Feather name="message-circle" size={22} color={colors.textSubtle} />
      </View>
      <Text className="text-center text-[13px] leading-[19px] text-content-subtle">
        Cuando hables con alguien, tus conversaciones van a aparecer acá.
      </Text>
    </View>
  );
}
