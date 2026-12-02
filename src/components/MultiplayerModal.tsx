import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { PlayerId } from '../types/game';
import { NetworkPlayer, RoomConfig } from '../types/multiplayer';
import {
  Users,
  Wifi,
  Copy,
  Check,
  QrCode,
  Play,
  LogOut,
  Sparkles,
  Bot,
  UserCheck,
  Shield,
  X,
  Share2,
} from 'lucide-react';

interface MultiplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isHost: boolean;
  isInRoom: boolean;
  roomCode: string | null;
  mySeatId: PlayerId;
  roomConfig: RoomConfig | null;
  defaultPlayerName?: string;
  onHostRoom: (playerName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string, preferredSeat: PlayerId) => void;
  onClaimSeat?: (seatId: PlayerId) => void;
  onLeaveRoom: () => void;
  onStartMatch: () => void;
  connectionStatus: 'IDLE' | 'CONNECTING' | 'CONNECTED' | 'ERROR';
  errorMessage: string | null;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  onClose,
  isHost,
  isInRoom,
  roomCode,
  mySeatId,
  roomConfig,
  defaultPlayerName = 'Player 1',
  onHostRoom,
  onJoinRoom,
  onClaimSeat,
  onLeaveRoom,
  onStartMatch,
  connectionStatus,
  errorMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'HOST' | 'JOIN'>('HOST');
  const [hostName, setHostName] = useState(defaultPlayerName);
  const [joinName, setJoinName] = useState(defaultPlayerName);
  const [inputRoomCode, setInputRoomCode] = useState('');
  const [selectedSeat, setSelectedSeat] = useState<PlayerId>(1);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (defaultPlayerName) {
      setHostName(defaultPlayerName);
      setJoinName(defaultPlayerName);
    }
  }, [defaultPlayerName]);

  // Auto-fill room code from URL query param if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInputRoomCode(roomParam.toUpperCase());
      setActiveTab('JOIN');
    }
  }, []);

  if (!isOpen) return null;

  const currentUrl = window.location.origin + window.location.pathname;
  const inviteLink = roomCode ? `${currentUrl}?room=${roomCode}` : '';

  const handleCopyLink = () => {
    if (!inviteLink) return;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const seats: { id: PlayerId; label: string; team: string; color: string; bg: string }[] = [
    {
      id: 0,
      label: 'Seat 1 (South)',
      team: 'Team 1 (Host)',
      color: 'text-sky-400',
      bg: 'border-sky-500/40 bg-sky-950/30',
    },
    {
      id: 1,
      label: 'Seat 2 (East)',
      team: 'Team 2 (Opponent)',
      color: 'text-rose-400',
      bg: 'border-rose-500/40 bg-rose-950/30',
    },
    {
      id: 2,
      label: 'Seat 3 (North)',
      team: 'Team 1 (Partner)',
      color: 'text-sky-400',
      bg: 'border-sky-500/40 bg-sky-950/30',
    },
    {
      id: 3,
      label: 'Seat 4 (West)',
      team: 'Team 2 (Opponent)',
      color: 'text-rose-400',
      bg: 'border-rose-500/40 bg-rose-950/30',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black font-serif text-white">
                4-Player Local Multiplayer
              </h2>
              <p className="text-xs text-slate-400">
                Play live with 4 friends over Local Wi-Fi / Hotspot
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
            <span className="font-bold">Error:</span> {errorMessage}
          </div>
        )}

        {/* If Already in Room: Show Active Lobby */}
        {isInRoom && roomConfig ? (
          <div className="flex flex-col gap-4">
            {/* Room Code & Info Banner */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Room Code
                  </span>
                  <div className="text-2xl sm:text-3xl font-mono font-black text-amber-400 tracking-wider">
                    {roomConfig.roomCode}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQr(!showQr)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
                    title="Show QR Code"
                  >
                    <QrCode className="w-4 h-4 text-amber-400" />
                    <span>QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="p-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>

              {/* QR Code Reveal */}
              {showQr && (
                <div className="p-4 bg-white rounded-2xl flex flex-col items-center justify-center gap-2 animate-in fade-in">
                  <QRCodeSVG value={inviteLink} size={160} level="M" />
                  <span className="text-[11px] text-slate-800 font-bold text-center">
                    Friends can scan this with phone camera to join!
                  </span>
                </div>
              )}
            </div>

            {/* 4 Seats in Room */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-2">
                Table Seats (4 Players):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {seats.map((seat) => {
                  const player = roomConfig.players[seat.id];
                  const isMe = mySeatId === seat.id;
                  const canSwitchTo = !isHost && !roomConfig.isMatchStarted && !player && seat.id !== 0 && !!onClaimSeat;

                  return (
                    <div
                      key={seat.id}
                      onClick={() => {
                        if (canSwitchTo) onClaimSeat!(seat.id);
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                        seat.bg
                      } ${isMe ? 'ring-2 ring-amber-400 shadow-lg' : ''} ${
                        canSwitchTo ? 'cursor-pointer hover:ring-2 hover:ring-emerald-400/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                            player ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {player ? <UserCheck className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white">
                              {player ? player.name : 'AI Bot'}
                            </span>
                            {isMe && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black">
                                YOU
                              </span>
                            )}
                          </div>
                          <span className={`text-[10px] font-bold ${seat.color}`}>
                            {seat.label} • {seat.team}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          player
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {player ? (player.isHost ? 'Host' : 'Ready') : 'Auto Bot'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actions: Start Game (Host) / Leave Room */}
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
              {isHost ? (
                <button
                  type="button"
                  onClick={() => {
                    onStartMatch();
                    onClose();
                  }}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-2xl shadow-xl transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Match (Empty seats will be Bots)</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-amber-300 animate-pulse">
                  Connected! Waiting for Host to deal the first hand...
                </div>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-rose-200 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Leave Room &amp; Return to Single Player</span>
              </button>
            </div>
          </div>
        ) : (
          /* Not in room yet: Create or Join Tabs */
          <div className="flex flex-col gap-4">
            {/* Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('HOST')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'HOST'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Host a Room
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('JOIN')}
                className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'JOIN'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Join a Room
              </button>
            </div>

            {/* Tab 1: Host a Room */}
            {activeTab === 'HOST' && (
              <div className="flex flex-col gap-3 animate-in fade-in">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Your Name (Host):
                  </label>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="e.g. Sifat"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white focus:border-amber-400 outline-none"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-sky-950/40 border border-sky-400/40 flex items-start gap-2.5 text-xs text-sky-200">
                  <Wifi className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-white">🌐 Online Multiplayer:</strong> Play with up to 4 friends anywhere in the world across Wi-Fi or mobile data (4G/5G).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onHostRoom(hostName)}
                  disabled={connectionStatus === 'CONNECTING'}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm rounded-2xl shadow-xl transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer mt-1"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {connectionStatus === 'CONNECTING' ? 'Creating Room...' : 'Create Room & Generate Code'}
                  </span>
                </button>
              </div>
            )}

            {/* Tab 2: Join a Room */}
            {activeTab === 'JOIN' && (
              <div className="flex flex-col gap-3 animate-in fade-in">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Enter 4-Letter Room Code:
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={inputRoomCode}
                    onChange={(e) => setInputRoomCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
                    placeholder="e.g. 29BD"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-lg font-mono font-black text-amber-400 uppercase tracking-widest focus:border-amber-400 outline-none text-center"
                  />
                  <p className="text-[11px] text-slate-400 mt-1 text-center">
                    Enter the 4-letter code shown on Host screen (e.g. <span className="text-amber-300 font-mono font-bold">K9X2</span>)
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Your Name:
                  </label>
                  <input
                    type="text"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="e.g. Tanvir"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white focus:border-amber-400 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Choose Your Seat:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 1 as PlayerId, label: 'Seat 2 (East)', desc: 'Opponent' },
                      { id: 2 as PlayerId, label: 'Seat 3 (North)', desc: 'Host Partner' },
                      { id: 3 as PlayerId, label: 'Seat 4 (West)', desc: 'Opponent' },
                    ].map((seat) => (
                      <button
                        key={seat.id}
                        type="button"
                        onClick={() => setSelectedSeat(seat.id)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-xs transition cursor-pointer ${
                          selectedSeat === seat.id
                            ? 'bg-amber-950 border-amber-400 text-amber-200 ring-2 ring-amber-400/40'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className="font-bold text-white">{seat.label}</span>
                        <span className="text-[10px] opacity-75">{seat.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onJoinRoom(inputRoomCode, joinName, selectedSeat)}
                  disabled={!inputRoomCode.trim() || connectionStatus === 'CONNECTING'}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-2xl shadow-xl transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer mt-1 disabled:opacity-50"
                >
                  <Wifi className="w-4 h-4" />
                  <span>
                    {connectionStatus === 'CONNECTING' ? 'Connecting to Room...' : 'Connect & Join Table'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
