import { useEffect } from "react";
import { playSound, primeAudio } from "../audio/sounds";

export function useInteractionSounds() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("button");
      if (!button || button.disabled || button.matches(".sound-toggle")) return;
      primeAudio();
      if (button.matches(".start-btn, .stage-card button, .request-actions button, .block-modal button[type=submit]")) return;
      playSound("click");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
