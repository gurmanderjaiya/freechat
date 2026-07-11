import { useRef, useEffect } from "react";
import { useCall } from "../../contexts/CallContext";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from "lucide-react";

interface VideoCallProps {
  isVideo: boolean;
}

export function VideoCall({ isVideo }: VideoCallProps) {
  const { localStream, remoteStream, toggleAudio, toggleVideo, endCall } = useCall();
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col">
      {/* Remote video (full screen) */}
      <div className="flex-1 relative">
        {isVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-white">
              <div className="w-32 h-32 mx-auto bg-gray-700 rounded-full flex items-center justify-center mb-4">
                <Phone size={48} className="text-green-400" />
              </div>
              <p className="text-xl font-semibold">Voice Call</p>
            </div>
          </div>
        )}

        {/* Local video (picture-in-picture) */}
        {isVideo && (
          <div className="absolute top-4 right-4 w-32 h-48 rounded-lg overflow-hidden shadow-lg">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Call controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4">
        <button
          onClick={toggleAudio}
          className="p-4 bg-gray-700 text-white rounded-full hover:bg-gray-600"
        >
          <Mic size={24} />
        </button>

        {isVideo && (
          <button
            onClick={toggleVideo}
            className="p-4 bg-gray-700 text-white rounded-full hover:bg-gray-600"
          >
            <Video size={24} />
          </button>
        )}

        <button
          onClick={endCall}
          className="p-4 bg-red-500 text-white rounded-full hover:bg-red-600"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
}
