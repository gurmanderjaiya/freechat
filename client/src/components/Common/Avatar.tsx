interface AvatarProps {
  src?: string;
  username: string;
  size?: "sm" | "md" | "lg";
  online?: boolean;
}

const sizeClasses = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
};

export function Avatar({ src, username, size = "md", online }: AvatarProps) {
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <div className="relative inline-flex">
      {src ? (
        <img
          src={src}
          alt={username}
          className={`${sizeClasses[size]} rounded-full object-cover`}
        />
      ) : (
        <div
          className={`${sizeClasses[size]} rounded-full bg-primary-500 text-white flex items-center justify-center font-semibold`}
        >
          {initials}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
            online ? "bg-green-500" : "bg-gray-400"
          }`}
        />
      )}
    </div>
  );
}
