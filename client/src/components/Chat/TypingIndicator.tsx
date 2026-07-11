import { Avatar } from "../Common/Avatar";

interface TypingIndicatorProps {
  usernames: string[];
}

export function TypingIndicator({ usernames }: TypingIndicatorProps) {
  if (usernames.length === 0) return null;

  const text =
    usernames.length === 1
      ? `${usernames[0]} is typing`
      : `${usernames.slice(0, -1).join(", ")} and ${usernames.slice(-1)} are typing`;

  return (
    <div className="px-4 py-2">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <div className="flex gap-1">
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
        <span>{text}</span>
      </div>
    </div>
  );
}
