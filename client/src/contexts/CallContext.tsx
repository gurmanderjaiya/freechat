import { createContext, useContext, useState, useRef, useCallback, useEffect, ReactNode } from "react";
import { useSocket } from "./SocketContext";
import { useAuth } from "./AuthContext";
import { Call } from "../types";

interface CallContextType {
  incomingCall: Call | null;
  activeCall: Call | null;
  callType: "audio" | "video";
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  initiateCall: (receiverId: string, type: "audio" | "video") => Promise<void>;
  acceptCall: (callId: string) => Promise<void>;
  rejectCall: (callId: string) => Promise<void>;
  endCall: () => Promise<void>;
  toggleAudio: () => void;
  toggleVideo: () => void;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export function CallProvider({ children }: { children: ReactNode }) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [incomingCall, setIncomingCall] = useState<Call | null>(null);
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [callType, setCallType] = useState<"audio" | "video">("audio");
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const peerConnection = useRef<RTCPeerConnection | null>(null);

  const createPeerConnection = useCallback(
    (targetUserId: string) => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit("signal:ice", {
            callId: activeCall?.id,
            candidate: event.candidate,
            targetUserId,
          });
        }
      };

      pc.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
      };

      peerConnection.current = pc;
      return pc;
    },
    [socket, activeCall]
  );

  useEffect(() => {
    if (!socket) return;

    socket.on("call:incoming", (data: { call: Call }) => {
      setIncomingCall(data.call);
      setCallType(data.call.type);
    });

    socket.on("call:accepted", async (data: { callId: string; conversationId: string }) => {
      if (activeCall) {
        setActiveCall({ ...activeCall, status: "active" });

        // Start media and create offer
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: callType === "video",
          });
          setLocalStream(stream);

          const pc = createPeerConnection(activeCall.receiverId);
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));

          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          socket.emit("signal:sdp", {
            callId: data.callId,
            sdp: offer,
            targetUserId: activeCall.receiverId,
          });
        } catch (error) {
          console.error("Failed to get media:", error);
        }
      }
    });

    socket.on("call:rejected", () => {
      setActiveCall(null);
      setLocalStream(null);
      setRemoteStream(null);
    });

    socket.on("call:ended", () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
      peerConnection.current?.close();
      peerConnection.current = null;
      setActiveCall(null);
      setIncomingCall(null);
      setLocalStream(null);
      setRemoteStream(null);
    });

    socket.on("signal:ice", (data: { candidate: RTCIceCandidate; senderId: string }) => {
      if (peerConnection.current) {
        peerConnection.current.addIceCandidate(data.candidate);
      }
    });

    socket.on(
      "signal:sdp",
      async (data: { sdp: RTCSessionDescription; senderId: string }) => {
        if (peerConnection.current) {
          await peerConnection.current.setRemoteDescription(data.sdp);

          if (data.sdp.type === "offer") {
            const answer = await peerConnection.current.createAnswer();
            await peerConnection.current.setLocalDescription(answer);

            socket.emit("signal:sdp", {
              callId: activeCall?.id,
              sdp: answer,
              targetUserId: data.senderId,
            });
          }
        }
      }
    );

    return () => {
      socket.off("call:incoming");
      socket.off("call:accepted");
      socket.off("call:rejected");
      socket.off("call:ended");
      socket.off("signal:ice");
      socket.off("signal:sdp");
    };
  }, [socket, activeCall, callType, localStream, createPeerConnection]);

  const initiateCall = async (receiverId: string, type: "audio" | "video") => {
    if (!socket) return;

    socket.emit(
      "call:initiate",
      { receiverId, type },
      (response: { call?: Call; error?: string }) => {
        if (response.call) {
          setActiveCall(response.call);
          setCallType(type);
        }
      }
    );
  };

  const acceptCall = async (callId: string) => {
    if (!socket) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      setLocalStream(stream);

      socket.emit("call:accept", { callId });

      if (incomingCall) {
        setActiveCall({ ...incomingCall, status: "active" });
        setIncomingCall(null);

        const pc = createPeerConnection(incomingCall.callerId);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }
    } catch (error) {
      console.error("Failed to get media:", error);
    }
  };

  const rejectCall = async (callId: string) => {
    if (!socket) return;

    socket.emit("call:reject", { callId });
    setIncomingCall(null);
  };

  const endCall = async () => {
    if (!socket || !activeCall) return;

    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }

    socket.emit("call:end", { callId: activeCall.id });
    peerConnection.current?.close();
    peerConnection.current = null;
    setActiveCall(null);
    setLocalStream(null);
    setRemoteStream(null);
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  return (
    <CallContext.Provider
      value={{
        incomingCall,
        activeCall,
        callType,
        localStream,
        remoteStream,
        initiateCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleAudio,
        toggleVideo,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const context = useContext(CallContext);
  if (context === undefined) {
    throw new Error("useCall must be used within a CallProvider");
  }
  return context;
}
