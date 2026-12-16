import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MessageSquare,
  FileText,
  Send,
  ScreenShare,
  ScreenShareOff,
  X,
  CircleAlert,
  LoaderCircle,
  UserRound,
} from 'lucide-react';
import {
  Room,
  RoomEvent,
  Track,
  type LocalTrack,
  type RemoteParticipant,
  type RemoteTrack,
} from 'livekit-client';
import { Appointment } from '../types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/apiClient.js';

interface TelehealthRoomModalProps {
  isOpen: boolean;
  appointment: Appointment;
  onClose: () => void;
  onSessionComplete: () => void;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  time: string;
}

type RoomStatus = 'requesting' | 'connecting' | 'connected' | 'reconnecting' | 'error';

function isChatPayload(value: unknown): value is { version: 1; text: string } {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return message.version === 1 && typeof message.text === 'string' && message.text.length <= 2000;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

function formatMessageTime(date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function TelehealthRoomModal({
  isOpen,
  appointment,
  onClose,
  onSessionComplete,
}: TelehealthRoomModalProps) {
  const { user } = useAuth();
  const isClinician = user?.role === 'physiotherapist' || user?.role === 'admin';
  const roomRef = useRef<Room | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const audioContainerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const remoteTrackRef = useRef<RemoteTrack | null>(null);
  const remoteParticipantIdentityRef = useRef<string | null>(null);

  const [roomStatus, setRoomStatus] = useState<RoomStatus>('requesting');
  const [roomError, setRoomError] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [localTrack, setLocalTrack] = useState<LocalTrack | null>(null);
  const [remoteTrack, setRemoteTrack] = useState<RemoteTrack | null>(null);
  const [remoteParticipant, setRemoteParticipant] = useState<RemoteParticipant | null>(null);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
  const [activePanel, setActivePanel] = useState<'chat' | 'notes'>('chat');
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState(appointment.clinicalNotes || '');
  const [notesStatus, setNotesStatus] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isEndingCall, setIsEndingCall] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isOpen || !user) return;

    let active = true;
    let durationTimer: ReturnType<typeof setInterval> | undefined;
    const connect = async () => {
      try {
        setRoomStatus('requesting');
        setRoomError('');
        setMediaError('');
        setMessages([]);
        setElapsedSeconds(0);
        setLocalTrack(null);
        setRemoteTrack(null);
        setRemoteParticipant(null);
        const response = await apiFetch('/api/telehealth/session-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appointmentId: appointment.id }),
        });
        const payload = await response.json() as {
          success?: boolean;
          token?: string;
          serverUrl?: string;
          error?: string;
        };
        if (!response.ok || !payload.success || !payload.token || !payload.serverUrl) {
          throw new Error(payload.error || 'Unable to authorize this video visit.');
        }

        if (!active) return;
        setRoomStatus('connecting');
        const room = new Room({ adaptiveStream: true, dynacast: true });
        roomRef.current = room;

        room.on(RoomEvent.Connected, () => {
          if (!active) return;
          setRoomStatus('connected');
          durationTimer = setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000);
          const participants = Array.from(room.remoteParticipants.values());
          setRemoteParticipant(participants[0] || null);
        });
        room.on(RoomEvent.Reconnecting, () => active && setRoomStatus('reconnecting'));
        room.on(RoomEvent.Reconnected, () => active && setRoomStatus('connected'));
        room.on(RoomEvent.Disconnected, () => {
          if (active) setRoomStatus('reconnecting');
        });
        room.on(RoomEvent.ParticipantConnected, (participant) => {
          if (active) {
            remoteParticipantIdentityRef.current = participant.identity;
            setRemoteParticipant(participant);
          }
        });
        room.on(RoomEvent.ParticipantDisconnected, (participant) => {
          if (remoteParticipantIdentityRef.current !== participant.identity) return;
          const remaining = Array.from(room.remoteParticipants.values());
          remoteParticipantIdentityRef.current = remaining[0]?.identity || null;
          if (active) setRemoteParticipant(remaining[0] || null);
        });
        room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
          if (!active) return;
          if (track.kind === Track.Kind.Video) {
            remoteTrackRef.current = track;
            setRemoteTrack(track);
            remoteParticipantIdentityRef.current = participant.identity;
            setRemoteParticipant(participant);
          } else if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
            const audioElement = track.attach();
            audioElement.autoplay = true;
            audioContainerRef.current.appendChild(audioElement);
          }
        });
        room.on(RoomEvent.TrackUnsubscribed, (track) => {
          if (remoteTrackRef.current === track) {
            remoteTrackRef.current = null;
            setRemoteTrack(null);
          }
          track.detach().forEach((element) => {
            if (element.parentElement === audioContainerRef.current) element.remove();
          });
        });
        room.on(RoomEvent.LocalTrackPublished, (publication) => {
          if (active && publication.source === Track.Source.Camera) {
            setLocalTrack(publication.track || null);
          }
        });
        room.on(RoomEvent.LocalTrackUnpublished, (publication) => {
          if (publication.source === Track.Source.Camera) {
            setLocalTrack(null);
          }
        });
        room.on(RoomEvent.DataReceived, (data, participant, _kind, topic) => {
          if (!active || topic !== 'chat' || !participant) return;
          let decoded: unknown;
          try {
            decoded = JSON.parse(new TextDecoder().decode(data));
          } catch {
            return;
          }
          if (!isChatPayload(decoded)) return;
          setMessages((current) => [...current, {
            id: crypto.randomUUID(),
            senderId: participant.identity,
            senderName: participant.name || 'Participant',
            text: decoded.text,
            time: formatMessageTime(),
          }]);
        });

        await room.connect(payload.serverUrl, payload.token);
        if (!active) {
          await room.disconnect();
          return;
        }
        try {
          await Promise.all([
            room.localParticipant.setCameraEnabled(true),
            room.localParticipant.setMicrophoneEnabled(true),
          ]);
          if (active) {
            setCameraEnabled(true);
            setMicrophoneEnabled(true);
          }
        } catch (error) {
          if (active) setMediaError(`Connected, but camera or microphone access failed: ${getErrorMessage(error)}`);
        }
      } catch (error) {
        if (active) {
          setRoomStatus('error');
          setRoomError(getErrorMessage(error));
        }
      }
    };

    void connect();
    return () => {
      active = false;
      if (durationTimer) clearInterval(durationTimer);
      remoteTrackRef.current = null;
      const room = roomRef.current;
      roomRef.current = null;
      if (room) void room.disconnect();
      remoteParticipantIdentityRef.current = null;
    };
  }, [appointment.id, isOpen, user?.id]);

  useEffect(() => {
    const video = localVideoRef.current;
    if (!video || !localTrack) return;
    localTrack.attach(video);
    return () => {
      localTrack.detach(video);
    };
  }, [localTrack]);

  useEffect(() => {
    const video = remoteVideoRef.current;
    if (!video || !remoteTrack) return;
    remoteTrack.attach(video);
    return () => {
      remoteTrack.detach(video);
    };
  }, [remoteTrack]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activePanel]);

  const toggleMicrophone = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const enabled = !microphoneEnabled;
      await room.localParticipant.setMicrophoneEnabled(enabled);
      setMicrophoneEnabled(enabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Microphone could not be changed: ${getErrorMessage(error)}`);
    }
  }, [microphoneEnabled]);

  const toggleCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const enabled = !cameraEnabled;
      await room.localParticipant.setCameraEnabled(enabled);
      setCameraEnabled(enabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Camera could not be changed: ${getErrorMessage(error)}`);
    }
  }, [cameraEnabled]);

  const toggleScreenShare = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    try {
      const enabled = !screenShareEnabled;
      await room.localParticipant.setScreenShareEnabled(enabled);
      setScreenShareEnabled(enabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Screen sharing could not be changed: ${getErrorMessage(error)}`);
    }
  }, [screenShareEnabled]);

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = messageDraft.trim();
    const room = roomRef.current;
    if (!text || !room || !user) return;
    try {
      await room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify({ version: 1, text })),
        { reliable: true, topic: 'chat' },
      );
      setMessages((current) => [...current, {
        id: crypto.randomUUID(),
        senderId: user.id,
        senderName: user.name,
        text,
        time: formatMessageTime(),
      }]);
      setMessageDraft('');
    } catch (error) {
      setMediaError(`Message could not be sent: ${getErrorMessage(error)}`);
    }
  };

  const saveNotes = async () => {
    if (!isClinician) return;
    setIsSavingNotes(true);
    setNotesStatus('');
    try {
      const response = await apiFetch(`/api/appointments/${appointment.id}/notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinicalNotes }),
      });
      const payload = await response.json() as { success?: boolean; error?: string };
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || 'Could not save consultation notes.');
      }
      setNotesStatus('Notes saved.');
    } catch (error) {
      setNotesStatus(getErrorMessage(error));
    } finally {
      setIsSavingNotes(false);
    }
  };

  const leaveCall = async () => {
    if (isClinician && appointment.status !== 'completed') {
      setIsEndingCall(true);
      try {
        const response = await apiFetch(`/api/appointments/${appointment.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'completed' }),
        });
        const payload = await response.json() as { success?: boolean; error?: string };
        if (!response.ok || !payload.success) {
          throw new Error(payload.error || 'Could not complete the appointment.');
        }
        onSessionComplete();
      } catch (error) {
        setRoomError(getErrorMessage(error));
        setIsEndingCall(false);
        return;
      }
    }
    await roomRef.current?.disconnect();
    onClose();
  };

  if (!isOpen) return null;

  const statusLabel = {
    requesting: 'Authorizing visit',
    connecting: 'Connecting to secure video',
    connected: 'Connected',
    reconnecting: 'Reconnecting',
    error: 'Connection failed',
  }[roomStatus];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-2 backdrop-blur-sm sm:p-4">
      <div className="relative flex h-[min(94dvh,900px)] w-full max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-[#0b1320] text-white shadow-2xl">
        <main className="relative flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold sm:text-base">
                {isClinician ? appointment.patientName : appointment.physiotherapistName}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                <span className={`h-2 w-2 rounded-full ${roomStatus === 'connected' ? 'bg-emerald-400' : roomStatus === 'error' ? 'bg-rose-400' : 'bg-amber-400'}`} />
                <span>{statusLabel}</span>
                {roomStatus === 'connected' && <span className="font-mono">{formatDuration(elapsedSeconds)}</span>}
              </div>
            </div>
            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                onClick={() => {
                  const wasOpen = activePanel === 'chat' && isMobilePanelOpen;
                  setActivePanel('chat');
                  setIsMobilePanelOpen(!wasOpen);
                }}
                aria-label="Toggle visit chat"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10"
              >
                <MessageSquare size={18} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const wasOpen = activePanel === 'notes' && isMobilePanelOpen;
                  setActivePanel('notes');
                  setIsMobilePanelOpen(!wasOpen);
                }}
                aria-label="Toggle visit notes"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10"
              >
                <FileText size={18} />
              </button>
            </div>
            <button type="button" onClick={onClose} aria-label="Close video visit" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
              <X size={20} />
            </button>
          </header>

          <section className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-900 p-3 sm:p-6">
            <video ref={remoteVideoRef} autoPlay playsInline className={`h-full w-full rounded-xl object-cover ${remoteTrack ? '' : 'hidden'}`} />
            {!remoteTrack && (
              <div className="flex max-w-md flex-col items-center text-center">
                {roomStatus === 'requesting' || roomStatus === 'connecting' ? (
                  <LoaderCircle className="mb-4 animate-spin text-teal-300" size={40} />
                ) : roomStatus === 'error' ? (
                  <CircleAlert className="mb-4 text-rose-300" size={40} />
                ) : (
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                    <UserRound size={36} />
                  </div>
                )}
                <p className="text-lg font-semibold">
                  {roomStatus === 'error' ? 'Unable to join this visit' : remoteParticipant?.name || 'Waiting for the other participant'}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {roomError || (roomStatus === 'connected' ? 'Your video will appear here when the other participant joins.' : 'The video room is being prepared.')}
                </p>
              </div>
            )}

            {localTrack && (
              <div className="absolute bottom-4 right-4 h-28 w-40 overflow-hidden rounded-xl border border-white/15 bg-slate-800 shadow-lg sm:bottom-6 sm:right-6 sm:h-36 sm:w-52">
                <video ref={localVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                <span className="absolute bottom-2 left-2 rounded bg-black/55 px-2 py-1 text-[10px]">You</span>
              </div>
            )}
            <div ref={audioContainerRef} className="hidden" aria-hidden="true" />
          </section>

          {mediaError && (
            <div role="status" className="mx-3 mb-2 flex items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-200 sm:mx-6">
              <CircleAlert size={14} className="shrink-0" />
              <span>{mediaError}</span>
            </div>
          )}

          <footer className="flex items-center justify-center gap-3 border-t border-white/10 px-3 py-4 sm:gap-5">
            <ControlButton label={microphoneEnabled ? 'Mute microphone' : 'Turn microphone on'} onClick={() => void toggleMicrophone()} disabled={roomStatus !== 'connected'} active={microphoneEnabled}>
              {microphoneEnabled ? <Mic size={19} /> : <MicOff size={19} />}
            </ControlButton>
            <ControlButton label={cameraEnabled ? 'Turn camera off' : 'Turn camera on'} onClick={() => void toggleCamera()} disabled={roomStatus !== 'connected'} active={cameraEnabled}>
              {cameraEnabled ? <Video size={19} /> : <VideoOff size={19} />}
            </ControlButton>
            <ControlButton label={screenShareEnabled ? 'Stop sharing screen' : 'Share screen'} onClick={() => void toggleScreenShare()} disabled={roomStatus !== 'connected'} active={screenShareEnabled}>
              {screenShareEnabled ? <ScreenShareOff size={19} /> : <ScreenShare size={19} />}
            </ControlButton>
            <button
              type="button"
              onClick={() => void leaveCall()}
              disabled={isEndingCall}
              aria-label={isClinician ? 'End consultation' : 'Leave video visit'}
              className="flex h-12 items-center gap-2 rounded-full bg-rose-600 px-5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
            >
              {isEndingCall ? <LoaderCircle size={18} className="animate-spin" /> : <PhoneOff size={18} />}
              <span className="hidden sm:inline">{isClinician ? 'End consultation' : 'Leave'}</span>
            </button>
          </footer>
        </main>

        <aside className={`${isMobilePanelOpen ? 'absolute inset-x-0 top-[58px] bottom-[76px] z-20 flex w-full' : 'hidden'} shrink-0 flex-col border-l border-white/10 bg-[#101a29] md:static md:flex md:w-80`}>
          <div className="flex border-b border-white/10">
            <button type="button" onClick={() => setActivePanel('chat')} className={`flex flex-1 items-center justify-center gap-2 py-4 text-sm ${activePanel === 'chat' ? 'border-b-2 border-teal-300 text-white' : 'text-slate-400'}`}>
              <MessageSquare size={16} /> Chat
            </button>
            <button type="button" onClick={() => setActivePanel('notes')} className={`flex flex-1 items-center justify-center gap-2 py-4 text-sm ${activePanel === 'notes' ? 'border-b-2 border-teal-300 text-white' : 'text-slate-400'}`}>
              <FileText size={16} /> {isClinician ? 'Notes' : 'Visit notes'}
            </button>
          </div>

          {activePanel === 'chat' ? (
            <>
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {messages.length === 0 && <p className="pt-8 text-center text-sm text-slate-500">Messages appear here when sent during this visit.</p>}
                {messages.map((message) => {
                  const ownMessage = message.senderId === user?.id;
                  return (
                    <div key={message.id} className={`flex flex-col ${ownMessage ? 'items-end' : 'items-start'}`}>
                      <span className="mb-1 text-[11px] text-slate-500">{ownMessage ? 'You' : message.senderName} · {message.time}</span>
                      <p className={`max-w-[90%] break-words rounded-xl px-3 py-2 text-sm ${ownMessage ? 'bg-teal-700 text-white' : 'bg-slate-800 text-slate-200'}`}>{message.text}</p>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
              <form onSubmit={(event) => void sendMessage(event)} className="flex gap-2 border-t border-white/10 p-3">
                <input
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  maxLength={2000}
                  placeholder="Message..."
                  aria-label="Chat message"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-teal-400"
                />
                <button type="submit" disabled={!messageDraft.trim() || roomStatus !== 'connected'} aria-label="Send message" className="rounded-lg bg-teal-600 px-3 text-white hover:bg-teal-500 disabled:opacity-50">
                  <Send size={17} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col p-4">
              <p className="mb-3 text-xs leading-5 text-slate-400">
                {isClinician ? 'Consultation notes are saved to this appointment.' : 'Notes shared for this appointment.'}
              </p>
              <textarea
                value={clinicalNotes}
                onChange={(event) => setClinicalNotes(event.target.value)}
                readOnly={!isClinician}
                maxLength={10000}
                placeholder={isClinician ? 'Record relevant consultation notes...' : 'No notes have been added yet.'}
                className="min-h-0 flex-1 resize-none rounded-lg border border-white/10 bg-slate-900 p-3 text-sm leading-6 text-slate-200 outline-none focus:border-teal-400 read-only:opacity-80"
              />
              {isClinician && (
                <button type="button" onClick={() => void saveNotes()} disabled={isSavingNotes} className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-60">
                  {isSavingNotes && <LoaderCircle size={15} className="animate-spin" />}
                  Save notes
                </button>
              )}
              {notesStatus && <p role="status" className="mt-2 text-xs text-slate-300">{notesStatus}</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex h-12 w-12 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-rose-700/80 text-white hover:bg-rose-600'}`}
    >
      {children}
    </button>
  );
}

export default TelehealthRoomModal;
