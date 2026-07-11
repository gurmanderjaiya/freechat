import { useState, useEffect } from "react";
import { useSocket } from "../../contexts/SocketContext";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../api/client";
import { Conversation, Contact } from "../../types";
import { Avatar } from "../Common/Avatar";
import { Plus, Search, LogOut } from "lucide-react";

interface ConversationListProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ConversationList({ selectedId, onSelect }: ConversationListProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { onlineUsers } = useSocket();
  const { user, logout } = useAuth();

  useEffect(() => {
    fetchConversations();
    fetchContacts();
  }, []);

  const fetchConversations = async () => {
    try {
      const res = await api.get("/conversations");
      setConversations(res.data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await api.get("/contacts");
      setContacts(res.data);
    } catch (error) {
      console.error("Failed to fetch contacts:", error);
    }
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const res = await api.get(`/auth/search?q=${query}`);
      setSearchResults(res.data);
    } catch (error) {
      console.error("Failed to search users:", error);
    }
  };

  const startConversation = async (userId: string) => {
    try {
      const res = await api.post("/conversations", { participantIds: [userId] });
      const newConversation = res.data;

      setConversations((prev) => {
        const exists = prev.find((c) => c.id === newConversation.id);
        if (exists) return prev;
        return [newConversation, ...prev];
      });

      onSelect(newConversation.id);
      setShowSearch(false);
      setSearchQuery("");
      setSearchResults([]);
    } catch (error) {
      console.error("Failed to start conversation:", error);
    }
  };

  const addContact = async (userId: string) => {
    try {
      await api.post("/contacts", { contactId: userId });
      fetchContacts();
    } catch (error) {
      console.error("Failed to add contact:", error);
    }
  };

  const getOtherParticipant = (conversation: Conversation) => {
    return conversation.participants.find((p) => p.userId !== user?.id)?.user;
  };

  const isContact = (userId: string) => {
    return contacts.some((c) => c.contactId === userId);
  };

  return (
    <div className="w-80 border-r border-gray-200 flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Chats</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
            >
              <Plus size={20} />
            </button>
            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchUsers(e.target.value);
                }}
                className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                autoFocus
              />
            </div>

            {searchResults.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer"
                    onClick={() => startConversation(result.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar username={result.username} size="sm" online={result.status === "online"} />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{result.username}</p>
                        <p className="text-xs text-gray-500">{result.email}</p>
                      </div>
                    </div>
                    {!isContact(result.id) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addContact(result.id);
                        }}
                        className="text-xs text-primary-600 hover:text-primary-700"
                      >
                        Add
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs mt-1">Click + to start a new chat</p>
          </div>
        ) : (
          conversations.map((conversation) => {
            const otherUser = getOtherParticipant(conversation);
            if (!otherUser) return null;

            const lastMessage = conversation.messages[0];
            const isSelected = selectedId === conversation.id;
            const isOnline = onlineUsers.has(otherUser.id);

            return (
              <div
                key={conversation.id}
                onClick={() => onSelect(conversation.id)}
                className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 ${
                  isSelected ? "bg-primary-50" : ""
                }`}
              >
                <Avatar username={otherUser.username} size="md" online={isOnline} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900 truncate">{otherUser.username}</p>
                    {lastMessage && (
                      <span className="text-xs text-gray-400">
                        {new Date(lastMessage.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                  {lastMessage && (
                    <p className="text-sm text-gray-500 truncate">
                      {lastMessage.senderId === user?.id && "You: "}
                      {lastMessage.content || lastMessage.type}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
