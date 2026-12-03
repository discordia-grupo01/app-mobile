import type {
  MessageAuthor,
  ServerSummary,
  UnreadFlags,
} from "@discordia/client-shared";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DmConversationList } from "../features/direct-messages/components/DmConversationList";
import { DmConversationScreen } from "../features/direct-messages/components/DmConversationScreen";
import { StartDmSheet } from "../features/direct-messages/components/StartDmSheet";
import { useDmCandidates } from "../features/direct-messages/useDmCandidates";
import type { useDirectMessages } from "../features/direct-messages/useDirectMessages";
import { UserProfileBar } from "../features/servers/components/account/UserProfileBar";
import { ServerRail } from "../features/servers/components/rail/ServerRail";
import { accountSettingsRequest } from "../lib/navigationRequests";

interface DirectMessagesScreenProps {
  servers: ServerSummary[];
  userName?: string | null;
  currentAuthor: MessageAuthor | null;
  directMessages: ReturnType<typeof useDirectMessages>;
  onSwitchServer: (serverId: string) => void;
  onAddServer: () => void;
  unreadByServer?: Record<string, UnreadFlags>;
  onLogout: () => void;
  /** Reemplaza toda la pantalla (queda solo la barra de perfil) cuando no hay nada que mostrar. */
  welcome?: ReactNode;
}

export function DirectMessagesScreen({
  servers,
  userName,
  currentAuthor,
  directMessages,
  unreadByServer,
  onSwitchServer,
  onAddServer,
  onLogout,
  welcome = null,
}: DirectMessagesScreenProps) {
  const insets = useSafeAreaInsets();
  const [isStartSheetVisible, setIsStartSheetVisible] = useState(false);
  const {
    conversations,
    isLoading,
    loadError,
    activeSummary,
    openConversation,
    closeConversation,
    sendMessage,
    isConnected,
    retry,
  } = directMessages;
  // La barra de cuenta (que abre la configuración) solo está en la lista, no
  // dentro de la conversación: se cierra el DM y se pide recién con la lista
  // montada. Los efectos de los hijos corren antes, así que ya escucha.
  const premiumAfterClose = useRef(false);
  useEffect(() => {
    if (activeSummary || !premiumAfterClose.current) return;
    premiumAfterClose.current = false;
    accountSettingsRequest.request("subscriptions");
  }, [activeSummary]);

  // "Ver Premium" o compras desde un DM abierto: cierra la conversación para que
  // UserProfileBar (en DmConversationList) atienda el pedido.
  useEffect(
    () =>
      accountSettingsRequest.subscribe(() => {
        closeConversation();
      }),
    [closeConversation],
  );

  const { candidates, isLoading: isLoadingCandidates } = useDmCandidates(
    servers,
    currentAuthor?.id ?? null,
    isStartSheetVisible,
  );

  if (currentAuthor && activeSummary) {
    return (
      <DmConversationScreen
        currentAuthor={currentAuthor}
        summary={activeSummary}
        onSend={sendMessage}
        isConnected={isConnected}
        onBack={closeConversation}
        onOpenPremium={() => {
          premiumAfterClose.current = true;
          closeConversation();
        }}
      />
    );
  }

  // Sin servidores ni conversaciones la bienvenida ocupa toda la pantalla: la
  // barra de servidores no suma nada, crear o unirse ya esta en la bienvenida.
  if (welcome) {
    return (
      <View className="flex-1 bg-surface-sunken">
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow justify-center px-6 pb-10"
          contentContainerStyle={{ paddingTop: insets.top + 24 }}
        >
          {welcome}
        </ScrollView>
        <UserProfileBar userName={userName} onLogout={onLogout} />
      </View>
    );
  }

  return (
    <View className="flex-1 flex-row bg-surface-sunken">
      <ServerRail
        servers={servers}
        activeServerId={null}
        isDirectMessagesActive
        unreadByServer={unreadByServer}
        onOpenDirectMessages={() => {}}
        onSelectServer={onSwitchServer}
        onAddServer={onAddServer}
      />

      <DmConversationList
        conversations={conversations}
        isLoading={isLoading}
        loadError={loadError}
        isOffline={loadError !== null && !isConnected}
        onRetryLoad={retry}
        activePartnerId={activeSummary?.partner.id ?? null}
        userName={userName}
        onSelect={openConversation}
        onStartNew={() => setIsStartSheetVisible(true)}
        onLogout={onLogout}
      />

      <StartDmSheet
        visible={isStartSheetVisible}
        partners={candidates}
        isLoading={isLoadingCandidates}
        onClose={() => setIsStartSheetVisible(false)}
        onStart={(partner) => {
          openConversation(partner.id, partner);
          setIsStartSheetVisible(false);
        }}
      />
    </View>
  );
}
