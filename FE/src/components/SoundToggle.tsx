import { useState } from "react";
import { isSoundEnabled, playSound, primeAudio, setSoundEnabled } from "../audio/sounds";
import "../styles/sound-toggle.css";

export default function SoundToggle() {
  const [enabled, setEnabled] = useState(isSoundEnabled);
  return <button type="button" className="sound-toggle" aria-label={enabled ? "효과음 끄기" : "효과음 켜기"} aria-pressed={enabled} title={enabled ? "효과음 끄기" : "효과음 켜기"} onClick={() => {
    setSoundEnabled(!enabled); setEnabled(!enabled);
    if (!enabled) { primeAudio(); playSound("click"); }
  }}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4V9Z" />{enabled ? <><path d="M16 8q4 4 0 8" /><path d="M19 5q7 7 0 14" /></> : <path d="m17 9 5 6m0-6-5 6" />}</svg><span>효과음 {enabled ? "ON" : "OFF"}</span></button>;
}
