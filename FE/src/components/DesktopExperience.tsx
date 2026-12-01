import { useEffect, useRef, useState } from "react";
import DesktopScreen from "./DesktopScreen";
import "../styles/desktop-experience.css";

type DesktopExperienceProps = {
  onOpenProgram: () => void;
};

export default function DesktopExperience({
  onOpenProgram,
}: DesktopExperienceProps) {
  const [phase, setPhase] = useState<"intro" | "fading" | "desktop">("intro");
  const [needsPlay, setNeedsPlay] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let active = true;
    video.play().catch(() => {
      if (active && video.paused) setNeedsPlay(true);
    });

    return () => {
      active = false;
      video.pause();
    };
  }, []);

  useEffect(() => {
    if (phase !== "fading") return;

    // transitionend가 생략되는 환경에서도 데스크톱으로 이동합니다.
    const timer = window.setTimeout(() => setPhase("desktop"), 500);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function finishIntro() {
    if (phase !== "intro") return;
    videoRef.current?.pause();
    setPhase("fading");
  }

  function playIntro() {
    videoRef.current?.play().catch(() => setNeedsPlay(true));
  }

  return (
    <main className="desktop-experience">
      <div className="desktop-stage">
        <DesktopScreen
          onOpenProgram={onOpenProgram}
          disabled={phase !== "desktop"}
        />

        {phase !== "desktop" && (
          <div
            className={`intro-layer${phase === "fading" ? " is-fading" : ""}`}
            aria-label="인트로 영상"
            aria-hidden={phase === "fading"}
            onTransitionEnd={(event) => {
              if (
                event.target === event.currentTarget &&
                event.propertyName === "opacity"
              ) {
                setPhase("desktop");
              }
            }}
          >
            <video
              ref={videoRef}
              className="intro-video"
              src="/videos/proxy-gatekeeper-intro.mp4"
              autoPlay
              muted
              playsInline
              preload="auto"
              onEnded={finishIntro}
              onPlaying={() => setNeedsPlay(false)}
              onError={() => setVideoFailed(true)}
              aria-label="사무실에서 관제 데스크톱으로 이어지는 영상"
            />

            {phase === "intro" && (
              <>
                {videoFailed ? (
                  <p className="intro-message" role="status">
                    영상을 불러오지 못했습니다. 건너뛰기로 시작할 수 있습니다.
                  </p>
                ) : (
                  needsPlay && (
                    <button
                      className="intro-play"
                      onClick={playIntro}
                      type="button"
                    >
                      인트로 재생
                    </button>
                  )
                )}
                <button
                  className="intro-skip"
                  onClick={finishIntro}
                  type="button"
                >
                  인트로 건너뛰기
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
