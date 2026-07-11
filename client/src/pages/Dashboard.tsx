import { useState } from "react";
import { ConversationList } from "../components/Chat/ConversationList";
import { ChatLayout } from "../components/Chat/ChatLayout";

export function Dashboard() {
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);

  return (
    <div className="h-screen flex">
      <ConversationList
        selectedId={selectedConversation}
        onSelect={setSelectedConversation}
      />

      {selectedConversation ? (
        <ChatLayout conversationId={selectedConversation} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-700 mb-2">Welcome to ChatConnect</h2>
            <p className="text-gray-500">Select a conversation or start a new one</p>
          </div>
        </div>
      )}
    </div>
  );
}
