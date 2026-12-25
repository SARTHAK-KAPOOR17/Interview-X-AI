"use client";

import React, { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import Image from "next/image";

export type AvatarState = "disconnected" | "connecting" | "listening" | "thinking" | "speaking" | "interrupted" | "paused" | "reconnecting" | "completed" | "error";

export interface AiInterviewAvatarProps {
  panelistName: string;
  panelistRole: string;
  state: AvatarState;
  accentColor?: string;
  avatarPersona?: "elena" | "marcus" | "sarah";
  imageSrc?: string;
  audioLevel?: number;
}

export default function AiInterviewAvatar({
  panelistName,
  panelistRole,
  state,
  accentColor = "#06b6d4",
  avatarPersona = "elena",
  imageSrc,
  audioLevel = 0,
}: AiInterviewAvatarProps) {
  const [blink, setBlink] = useState(false);
  const speakingLevel = state === "speaking" ? Math.max(0, Math.min(1, audioLevel * 4)) : 0;
  const mouthOpen = speakingLevel > 0.025 ? Math.min(8, speakingLevel * 8) : 0;

  // Periodic eye blink simulation
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 160);
    }, 3800 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, []);

  const personaConfig = {
    elena: {
      hairColor: "#1e293b",
      suitColor: "#0f172a",
      accentGrad: "from-cyan-500/20 to-blue-600/30",
      eyeColor: "#38bdf8",
      skinTone: "#f1d4be",
      title: "Dr. Elena Vance (System Architect)",
    },
    marcus: {
      hairColor: "#0f172a",
      suitColor: "#1e1b4b",
      accentGrad: "from-blue-500/20 to-indigo-600/30",
      eyeColor: "#60a5fa",
      skinTone: "#d6a987",
      title: "Marcus Chen (VP of Engineering)",
    },
    sarah: {
      hairColor: "#475569",
      suitColor: "#2e1065",
      accentGrad: "from-purple-500/20 to-violet-600/30",
      eyeColor: "#c084fc",
      skinTone: "#fde2d0",
      title: "Sarah Jenkins (Leadership Assessor)",
    },
  }[avatarPersona];

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none overflow-hidden">
      {/* Background Ambience / Glow */}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${personaConfig.accentGrad} opacity-30 transition-opacity duration-500 pointer-events-none`}
      />

      {/* Interview state and local avatar modality label */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          <Badge
            variant={
              state === "speaking"
                ? "cyan"
                : state === "thinking"
                ? "violet"
              : state === "interrupted" || state === "error"
                ? "rose"
                : state === "completed"
                ? "emerald"
                : "default"
            }
            className="capitalize font-mono flex items-center gap-1.5 px-3 py-1 text-xs shadow-md"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                state === "speaking"
                  ? "bg-cyan-400 animate-pulse"
                  : state === "thinking"
                  ? "bg-violet-400 animate-spin"
                  : state === "interrupted" || state === "error"
                  ? "bg-rose-400"
                  : state === "connecting" || state === "reconnecting"
                  ? "bg-amber-400 animate-pulse"
                  : state === "completed"
                  ? "bg-blue-500"
                  : "bg-emerald-400"
              }`}
            />
            <span>{state === "completed" ? "Completed" : state === "error" ? "Connection error" : state === "connecting" ? "Connecting" : state === "reconnecting" ? "Reconnecting" : state}</span>
          </Badge>

          {/* This vector portrait is a local illustration, not generated video. */}
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800 text-[10px] text-slate-300">
            <span>Local illustration · PCM-driven mouth</span>
          </div>
        </div>
      </div>

      {/* Swap imageSrc for a hosted avatar later; the fallback SVG is illustrative. */}
      <div
        className={`interviewer-head-motion relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center transition-transform duration-300 ${state === "speaking" ? "interviewer-head-motion-speaking" : ""}`}
      >
        {/* Dynamic Synaptic Neural Halo */}
        <div
          className={`absolute inset-0 rounded-full transition-all duration-300 ${
            state === "speaking"
              ? "ring-4 ring-cyan-500/40 shadow-2xl shadow-cyan-500/30 scale-105"
              : state === "thinking"
              ? "ring-4 ring-violet-500/40 shadow-2xl shadow-violet-500/30 animate-pulse"
              : state === "interrupted" || state === "error"
              ? "ring-4 ring-rose-500/40 shadow-2xl shadow-rose-500/30"
              : state === "connecting" || state === "reconnecting"
              ? "ring-4 ring-amber-400/40 shadow-xl shadow-amber-400/20 animate-pulse"
              : state === "completed"
              ? "ring-2 ring-blue-400/70"
              : "ring-2 ring-slate-800"
          }`}
        />

        {/* Detailed Human-Like Vector Facial Structure */}
        {imageSrc ? <Image src={imageSrc} alt={`${panelistName}, AI interviewer avatar`} fill sizes="320px" unoptimized className="relative z-10 rounded-full object-cover" /> : <svg
          viewBox="0 0 200 220"
          className="w-full h-full drop-shadow-2xl"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="faceGrad" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#fae5d3" />
              <stop offset="85%" stopColor={personaConfig.skinTone} />
              <stop offset="100%" stopColor="#c59b7d" />
            </radialGradient>
            <linearGradient id="suitGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor={personaConfig.suitColor} />
            </linearGradient>
            <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor={personaConfig.hairColor} />
            </linearGradient>
          </defs>

          {/* Shoulders & Business Suit */}
          <path
            d="M 30 220 L 30 180 C 45 155, 75 145, 100 145 C 125 145, 155 155, 170 180 L 170 220 Z"
            fill="url(#suitGrad)"
          />

          {/* Collar & Tech Lapel */}
          <polygon points="100,165 80,145 100,145" fill="#f8fafc" />
          <polygon points="100,165 120,145 100,145" fill="#f8fafc" />
          <line x1="100" y1="165" x2="100" y2="220" stroke={accentColor} strokeWidth="1.5" />

          {/* Neck */}
          <rect x="85" y="125" width="30" height="30" rx="6" fill={personaConfig.skinTone} />

          {/* Hair Background (Back of Head) */}
          <ellipse cx="100" cy="85" rx="54" ry="60" fill="url(#hairGrad)" />

          {/* Face Base */}
          <path
            d="M 58 75 C 58 120, 75 142, 100 142 C 125 142, 142 120, 142 75 C 142 45, 125 40, 100 40 C 75 40, 58 45, 58 75 Z"
            fill="url(#faceGrad)"
          />

          {/* Ears */}
          <ellipse cx="56" cy="88" rx="6" ry="11" fill={personaConfig.skinTone} />
          <ellipse cx="144" cy="88" rx="6" ry="11" fill={personaConfig.skinTone} />

          {/* Hair Styling Top & Sides */}
          <path
            d="M 52 70 C 50 35, 80 25, 100 25 C 125 25, 150 35, 148 70 C 140 45, 120 38, 100 38 C 78 38, 62 48, 52 70 Z"
            fill="url(#hairGrad)"
          />

          {/* Eyebrows */}
          <path
            d={state === "thinking" ? "M 70 65 Q 82 62 90 66" : "M 70 66 Q 80 63 90 65"}
            stroke="#1e293b"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={state === "thinking" ? "M 110 66 Q 118 62 130 65" : "M 110 65 Q 120 63 130 66"}
            stroke="#1e293b"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eyes (Blinking Support) */}
          {blink ? (
            <>
              <line x1="72" y1="78" x2="88" y2="78" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="112" y1="78" x2="128" y2="78" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              {/* Left Eye */}
              <ellipse cx="80" cy="77" rx="8" ry="5.5" fill="#ffffff" />
              <circle cx="80" cy="77" r="4.2" fill={personaConfig.eyeColor} />
              <circle cx="80" cy="77" r="2.2" fill="#090d16" />
              <circle cx="82" cy="75.5" r="1.2" fill="#ffffff" />

              {/* Right Eye */}
              <ellipse cx="120" cy="77" rx="8" ry="5.5" fill="#ffffff" />
              <circle cx="120" cy="77" r="4.2" fill={personaConfig.eyeColor} />
              <circle cx="120" cy="77" r="2.2" fill="#090d16" />
              <circle cx="122" cy="75.5" r="1.2" fill="#ffffff" />
            </>
          )}

          {/* Nose */}
          <path d="M 98 78 L 96 98 Q 100 102 104 98" stroke="#b08465" strokeWidth="1.6" fill="none" strokeLinecap="round" />

          {/* Mouth opening follows measured RMS amplitude from Gemini's PCM output. */}
          <path d="M 88 113 Q 100 120 112 113" stroke="#9f5656" strokeWidth="2" fill="none" strokeLinecap="round" opacity={mouthOpen > 0 ? 0 : 1} />
          <ellipse
            cx="100"
            cy="114"
            rx={8 + mouthOpen * 0.35}
            ry={mouthOpen}
            fill="#542d35"
            stroke="#9f5656"
            strokeWidth="1.5"
            opacity={mouthOpen > 0 ? 1 : 0}
          />
          {mouthOpen > 3 && <path d={`M ${94 - mouthOpen * 0.1} 114 Q 100 ${112 + mouthOpen * 0.2} ${106 + mouthOpen * 0.1} 114`} stroke="#fff7ed" strokeWidth="2" fill="none" strokeLinecap="round" />}
        </svg>}

        {/* Bars use the same measured PCM output level as the mouth. */}
        <div className="absolute bottom-2 left-6 right-6 flex items-center justify-center gap-1 h-6">
          {[20, 45, 80, 50, 95, 70, 30, 85, 100, 60, 40, 75, 50, 30, 80, 60, 90, 45].map((h, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-100 ${
                state === "speaking"
                  ? "bg-cyan-400"
                  : state === "listening"
                  ? "bg-emerald-400/60"
                  : state === "thinking"
                  ? "bg-violet-400/60"
                  : "bg-slate-700"
              }`}
              style={{ height: state === "speaking" ? `${2 + Math.round(speakingLevel * (h / 100) * 24)}px` : state === "listening" ? "4px" : "2px" }}
            />
          ))}
        </div>
      </div>

      {/* Avatar Caption Info */}
      <div className="text-center z-10 mt-2 space-y-0.5">
        <div className="text-sm font-bold text-white tracking-wide">{panelistName}</div>
        <div className="text-[11px] font-mono text-cyan-400">{panelistRole}</div>
      </div>
    </div>
  );
}
