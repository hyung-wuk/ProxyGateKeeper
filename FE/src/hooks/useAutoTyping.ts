import { useEffect, useState } from "react";

type AutoTypingOptions = {
  enabled?: boolean;
  startDelay?: number;
  interval?: number;
};

// 고정된 시연용 문자열을 한 글자씩 표시합니다.
export function useAutoTyping(
  text: string,
  { enabled = true, startDelay = 300, interval = 30 }: AutoTypingOptions = {},
) {
  const [count, setCount] = useState(0);
  const isComplete = enabled && count >= text.length;

  useEffect(() => {
    if (!enabled || isComplete) return;

    const timer = window.setTimeout(
      () => setCount((previous) => Math.min(previous + 1, text.length)),
      count === 0 ? startDelay : interval,
    );

    return () => window.clearTimeout(timer);
  }, [enabled, isComplete, count, text.length, startDelay, interval]);

  return {
    value: text.slice(0, count),
    isComplete,
  };
}
