import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RemoteMessage } from "../types";

export interface SpeechSettings {
  autoSpeak: boolean;
  queueMessages: boolean;
  interruptSpeech: boolean;
  notificationSound: boolean;
  voiceURI: string;
  rate: number;
  pitch: number;
  volume: number;
}

const defaultSettings: SpeechSettings = {
  autoSpeak: true,
  queueMessages: true,
  interruptSpeech: false,
  notificationSound: false,
  voiceURI: "",
  rate: 1,
  pitch: 1,
  volume: 1
};

function playSoftPing() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(880, audio.currentTime + 0.08);
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.18);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.2);
    window.setTimeout(() => void audio.close(), 450);
  } catch {
    // Notification sound is optional and should never block speech.
  }
}

export function useSpeechQueue() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [settings, setSettings] = useState<SpeechSettings>(defaultSettings);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const settingsRef = useRef(settings);
  const queueRef = useRef<RemoteMessage[]>([]);
  const speakingRef = useRef(false);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    const loadVoices = () => setVoices(window.speechSynthesis?.getVoices?.() || []);
    loadVoices();
    window.speechSynthesis?.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis?.removeEventListener?.("voiceschanged", loadVoices);
      window.speechSynthesis?.cancel();
    };
  }, []);

  const selectedVoice = useMemo(
    () => voices.find((voice) => voice.voiceURI === settings.voiceURI) || voices[0] || null,
    [settings.voiceURI, voices]
  );

  const speakNext = useCallback(() => {
    const next = queueRef.current.shift();
    if (!next) {
      speakingRef.current = false;
      setSpeakingMessageId(null);
      return;
    }

    const currentSettings = settingsRef.current;
    const utterance = new SpeechSynthesisUtterance(next.text);
    const voice = window.speechSynthesis
      ?.getVoices()
      ?.find((item) => item.voiceURI === currentSettings.voiceURI);
    if (voice) utterance.voice = voice;
    utterance.rate = currentSettings.rate;
    utterance.pitch = currentSettings.pitch;
    utterance.volume = currentSettings.volume;

    utterance.onstart = () => {
      speakingRef.current = true;
      setSpeakingMessageId(next.id);
    };
    utterance.onend = speakNext;
    utterance.onerror = speakNext;

    if (currentSettings.notificationSound) playSoftPing();
    window.speechSynthesis.speak(utterance);
  }, []);

  const enqueueSpeech = useCallback(
    (message: RemoteMessage) => {
      const currentSettings = settingsRef.current;
      if (!currentSettings.autoSpeak || !("speechSynthesis" in window)) return;

      if (currentSettings.interruptSpeech) {
        window.speechSynthesis.cancel();
        queueRef.current = [message];
        speakingRef.current = false;
        speakNext();
        return;
      }

      if (speakingRef.current && !currentSettings.queueMessages) return;
      queueRef.current.push(message);
      if (!speakingRef.current) speakNext();
    },
    [speakNext]
  );

  const stopSpeech = useCallback(() => {
    queueRef.current = [];
    speakingRef.current = false;
    setSpeakingMessageId(null);
    window.speechSynthesis?.cancel();
  }, []);

  const updateSettings = useCallback((patch: Partial<SpeechSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  return {
    voices,
    selectedVoice,
    settings,
    speakingMessageId,
    enqueueSpeech,
    stopSpeech,
    updateSettings
  };
}
