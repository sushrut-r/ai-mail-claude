'use strict';

/* ============================================
   VOICE MODULE — Web Speech API
   ============================================ */
const Voice = (() => {
  let utterance = null;
  let currentText = '';
  let isPlaying = false;
  let isPaused = false;
  let currentRate = 1;

  const isSupported = () => 'speechSynthesis' in window;

  const getVoices = () => {
    if (!isSupported()) return [];
    return window.speechSynthesis.getVoices();
  };

  const getBestVoice = (lang) => {
    const voices = getVoices();
    if (voices.length === 0) return null;
    const langCode = lang === 'hi' ? 'hi-IN' : 'en-IN';
    let voice = voices.find(v => v.lang === langCode);
    if (!voice) voice = voices.find(v => v.lang.startsWith(lang === 'hi' ? 'hi' : 'en'));
    if (!voice) voice = voices.find(v => v.default);
    return voice || voices[0];
  };

  const speak = (text, { rate = 1, onStart, onEnd, onPause, onResume } = {}) => {
    if (!isSupported()) return false;
    stop();
    currentText = text;
    currentRate = rate;

    utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.volume = 1;

    const lang = I18n.getLang();
    const voice = getBestVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

    utterance.onstart = () => { isPlaying = true; isPaused = false; if (onStart) onStart(); };
    utterance.onend = () => { isPlaying = false; isPaused = false; if (onEnd) onEnd(); };
    utterance.onerror = (e) => {
      isPlaying = false;
      if (e.error !== 'interrupted') console.warn('Speech error:', e.error);
    };
    utterance.onpause = () => { isPaused = true; if (onPause) onPause(); };
    utterance.onresume = () => { isPaused = false; if (onResume) onResume(); };

    window.speechSynthesis.speak(utterance);
    isPlaying = true;
    return true;
  };

  const pause = () => {
    if (isSupported() && isPlaying) {
      window.speechSynthesis.pause();
      isPaused = true;
    }
  };

  const resume = () => {
    if (isSupported() && isPaused) {
      window.speechSynthesis.resume();
      isPaused = false;
    }
  };

  const stop = () => {
    if (isSupported()) {
      window.speechSynthesis.cancel();
      isPlaying = false;
      isPaused = false;
    }
  };

  const setRate = (rate) => {
    currentRate = rate;
    if (isPlaying) {
      stop();
      speak(currentText, { rate });
    }
  };

  const getStatus = () => ({ isPlaying, isPaused, isSupported: isSupported() });

  return { speak, pause, resume, stop, setRate, isSupported, getVoices, getStatus };
})();

window.Voice = Voice;
