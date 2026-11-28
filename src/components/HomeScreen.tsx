import React from 'react';
import {
  Users,
  Bot,
  Play,
  Volume2,
  VolumeX,
  BookOpen,
  Wifi,
  Sparkles,
  User,
  ShieldCheck,
  ChevronRight,
  Flame,
} from 'lucide-react';

interface HomeScreenProps {
  playerName: string;
  onUpdatePlayerName: (name: string) => void;
  onStartSoloMatch: () => void;
  onOpenMultiplayer: () => void;
  onOpenRules: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  onUpdatePlayerName,
  onStartSoloMatch,
  onOpenMultiplayer,
  onOpenRules,
  isMuted,
  onToggleMute,
}) => {
  return (
    <div className="relative w-full min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-4 sm:p-6 overflow-y-auto select-none">
      {/* Background radial atmosphere */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_#0f2e22_0%,_#021a14_45%,_#020617_100%)] pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_bottom,_rgba(245,158,11,0.06)_0%,_transparent_60%)] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-4xl flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="29 Reverse Logo"
            className="w-11 h-11 rounded-2xl shadow-lg shadow-amber-500/25 object-cover border border-amber-400/40"
          />
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight font-serif text-white flex items-center gap-2">
              Twenty-Nine
              <span className="text-[10px] uppercase font-sans font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                Reverse &amp; Forward
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">Card Game • 28 Points</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            title="Rules & Hierarchy"
            className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer flex items-center gap-1.5 text-xs font-bold"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Rules</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-5 my-auto py-3">
        {/* Hero Logo Emblem */}
        <div className="flex flex-col items-center animate-in zoom-in duration-300">
          <img
            src="/logo.png"
            alt="29 Reverse Game Logo"
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl shadow-2xl shadow-amber-500/30 object-cover border-2 border-amber-400/50 hover:scale-105 transition-transform duration-300"
          />
        </div>

        {/* Username Setup Box */}
        <div className="w-full bg-slate-900/90 border-2 border-slate-800/90 rounded-3xl p-5 sm:p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <User className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Player Profile
              </span>
              <h3 className="text-base sm:text-lg font-black text-white">
                আপনার নাম (Username) সেট করুন
              </h3>
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              value={playerName}
              maxLength={20}
              onChange={(e) => onUpdatePlayerName(e.target.value)}
              placeholder="e.g. Sifat, Rahim, Player 1"
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-2xl px-4 py-3 text-base font-bold text-white placeholder-slate-500 focus:outline-none transition shadow-inner"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-500">
              {playerName.length}/20
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            এই নামটি টেবিলের ব্যাজে এবং মাল্টিপ্লেয়ারে বন্ধুদের রুমে প্রদর্শিত হবে।
          </p>
        </div>

        {/* Game Mode Selector Cards */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: 4-Player Friends Room */}
          <div
            onClick={onOpenMultiplayer}
            className="group relative bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-2 border-sky-500/40 hover:border-sky-400 rounded-3xl p-5 shadow-xl transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl group-hover:bg-sky-500/20 transition-all pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400 group-hover:scale-105 transition">
                  <Users className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-[10px] font-extrabold text-sky-300 uppercase tracking-wider flex items-center gap-1">
                  <Wifi className="w-3 h-3" /> Global &amp; Online
                </span>
              </div>

              <h2 className="text-lg font-black text-white group-hover:text-sky-300 transition">
                Play with Friends
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                দেশ বা বিদেশের যেকোনো প্রান্ত থেকে ৪ জন বন্ধু মিলে রুম কোড বা লিঙ্কের মাধ্যমে যুক্ত হয়ে খেলুন।
              </p>

              <div className="mt-4 flex flex-col gap-1 text-[11px] text-slate-300 font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  <span>হোস্ট ৪ অক্ষরের রুম কোড তৈরি করবেন</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  <span>বন্ধুরা সিট সিলেক্ট করে জয়েন করবেন</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  <span>হোস্ট "Start Match" চাপলেই সবার শুরু হবে</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="mt-6 w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-sm shadow-lg shadow-sky-900/40 flex items-center justify-center gap-2 transition active:scale-98"
            >
              <span>4-Player Room Lobby</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 2: Play vs Bot */}
          <div
            onClick={onStartSoloMatch}
            className="group relative bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-2 border-emerald-500/40 hover:border-emerald-400 rounded-3xl p-5 shadow-xl transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition">
                  <Bot className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-extrabold text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Offline / Solo
                </span>
              </div>

              <h2 className="text-lg font-black text-white group-hover:text-emerald-300 transition">
                Play vs Bot
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                একাই ঝটপট ৩টি স্মার্ট এআই বটের (North, East, West) বিপক্ষে খেলুন।
              </p>

              <div className="mt-4 flex flex-col gap-1 text-[11px] text-slate-300 font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>পরিচ্ছন্ন টেবিল: North, East, West ও You</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Forward '3' / Reverse '2' এবং Joker মোড</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>৭ম কার্ড ট্রাম্প ও ম্যারেজ (+/- ৪) রুলস</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="mt-6 w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-900/40 flex items-center justify-center gap-2 transition active:scale-98"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Match vs Bot</span>
            </button>
          </div>
        </div>

        {/* Hotspot & Bluetooth Connection Instructions Helper */}
        <div className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 font-bold text-slate-200 text-xs">
            <Wifi className="w-4 h-4 text-amber-400" />
            <span>বন্ধুদের সাথে হটস্পটে খেলার নিয়ম:</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-slate-400 text-[11px] ml-1">
            <li>যেকোনো ১ জনের ফোনের <strong className="text-slate-300">Hotspot (বা Wi-Fi)</strong> অন করে বাকি ৩ জন কানেক্ট হোন।</li>
            <li>হোস্ট <strong className="text-slate-300">Play with Friends</strong> এ গিয়ে <strong className="text-sky-300">Host Room</strong> চাপুন।</li>
            <li>স্ক্রিনে প্রদর্শিত <strong className="text-amber-300">Room Code</strong> বা <strong className="text-amber-300">QR Code</strong> বন্ধুদের দিন।</li>
            <li>বন্ধুরা তাদের ফোনে <strong className="text-slate-300">Join Room</strong> এ কোড লিখে নিজের সিট সিলেক্ট করে বসুন।</li>
            <li>সবাই যুক্ত হলে হোস্ট <strong className="text-emerald-400">Start Match</strong> চাপলেই সবার ফোনে একযোগে খেলা শুরু হবে!</li>
          </ol>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-4xl text-center text-[11px] text-slate-500 py-2">
        29 Card Game • Forward &amp; Reverse Mode Edition • Total 28 Points
      </footer>
    </div>
  );
};
