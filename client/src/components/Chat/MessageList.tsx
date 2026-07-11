import { useRef, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Message } from "../../types";
import { Avatar } from "../Common/Avatar";

interface MessageListProps {
  messages: Message[];
}

export function MessageList({ messages }: MessageListProps) {
  const { user } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString();
    }
  };

  const shouldShowDate = (index: number) => {
    if (index === 0) return true;
    const currentDate = new Date(messages[index].createdAt).toDateString();
    const prevDate = new Date(messages[index - 1].createdAt).toDateString();
    return currentDate !== prevDate;
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((message, index) => {
        const isOwn = message.senderId === user?.id;
        const showDate = shouldShowDate(index);

        return (
          <div key={message.id}>
            {showDate && (
              <div className="text-center my-4">
                <span className="text-xs text-gray-400 bg-white px-2">
                  {formatDate(message.createdAt)}
                </span>
              </div>
            )}

            <div className={`flex gap-3 ${isOwn ? "flex-row-reverse" : ""}`}>
              {!isOwn && <Avatar username={message.sender.username} size="sm" />}

              <div
                className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}
              >
                {!isOwn && (
                  <p className="text-xs text-gray-500 mb-1">{message.sender.username}</p>
                )}

                {message.type === "text" && (
                  <div
                    className={`px-4 py-2 rounded-2xl ${
                      isOwn
                        ? "bg-primary-500 text-white rounded-br-md"
                        : "bg-gray-100 text-gray-900 rounded-bl-md"
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                  </div>
                )}

                {message.type === "image" && message.fileUrl && (
                  <div
                    className={`rounded-2xl overflow-hidden ${
                      isOwn ? "rounded-br-md" : "rounded-bl-md"
                    }`}
                  >
                    <img
                      src={message.fileUrl}
                      alt="Shared image"
                      className="max-w-full max-h-80 object-cover"
                    />
                  </div>
                )}

                {message.type === "file" && (
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      isOwn
                        ? "bg-primary-500 text-white rounded-br-md"
                        : "bg-gray-100 text-gray-900 rounded-bl-md"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{message.fileName}</span>
                      {message.fileUrl && (
                        <a
                          href={message.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-xs"
                        >
                          Download
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <p
                  className={`text-xs mt-1 ${
                    isOwn ? "text-right text-gray-400" : "text-gray-400"
                  }`}
                >
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {isOwn && message.isRead && (
                    <span className="ml-1 text-primary-500">✓✓</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
