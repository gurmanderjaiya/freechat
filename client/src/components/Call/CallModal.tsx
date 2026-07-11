import { useCall } from "../../contexts/CallContext";
import { Avatar } from "../Common/Avatar";
import { Phone, PhoneOff } from "lucide-react";

export function CallModal() {
  const { incomingCall, acceptCall, rejectCall } = useCall();

  if (!incomingCall) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
        <div className="mb-6">
          <Avatar
            username={incomingCall.caller.username}
            size="lg"
            src={incomingCall.caller.avatar}
          />
        </div>

        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {incomingCall.caller.username}
        </h2>
        <p className="text-gray-500 mb-8">
          {incomingCall.type === "video" ? "Video" : "Voice"} call
        </p>

        <div className="flex items-center justify-center gap-8">
          <button
            onClick={() => rejectCall(incomingCall.id)}
            className="p-4 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
          >
            <PhoneOff size={24} />
          </button>

          <button
            onClick={() => acceptCall(incomingCall.id)}
            className="p-4 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
          >
            <Phone size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
