export default function DesktopPowerScreen({ onPowerOn }: { onPowerOn: () => void }) {
  return <main className="desktop-power-screen"><button type="button" onClick={onPowerOn}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2v10M6 5a9 9 0 1 0 12 0" /></svg><span>전원 켜기</span></button></main>;
}
