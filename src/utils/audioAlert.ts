// Web Audio API Synthesizer and Haptic Device Vibrator for LifeVault
// Designed under clean aesthetics under the context of "Dr. Intelligent"

let audioCtx: AudioContext | null = null;
let alertIntervalId: any = null;

// Initialize standard AudioContext lazily after user interaction
function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
}

/**
 * Triggers a beautiful professional dual-tone clinic alert chime
 * and fires physical device vibration patterns
 */
export function playAlertChime() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    
    // Play a friendly medical notification sequence (C5 -> E5 -> G5)
    const tones = [523.25, 659.25, 783.99]; // frequencies for C5, E5, G5
    
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.15);
      
      gainNode.gain.setValueAtTime(0.15, now + idx * 0.15);
      // Beautiful envelope decay
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.4);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(now + idx * 0.15);
      osc.stop(now + idx * 0.15 + 0.5);
    });

    // Device Physical Vibration - Standard clinical notify rhythm
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([150, 100, 150, 100, 250]);
    }
  } catch (err) {
    console.warn("Audio Alert Context failed to initialize or vibrate:", err);
  }
}

/**
 * Starts a recurring alert beep sequence (repeats every 2 seconds) for active alarms
 */
export function startAlertLoop() {
  if (alertIntervalId) return;
  
  // Instant trigger first
  playAlertChime();
  
  alertIntervalId = setInterval(() => {
    playAlertChime();
  }, 2200);
}

/**
 * Halts active notification sound loops safely
 */
export function stopAlertLoop() {
  if (alertIntervalId) {
    clearInterval(alertIntervalId);
    alertIntervalId = null;
  }
  // Cancel physical vibration if still active
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(0);
  }
}
