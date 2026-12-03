type Props = { onOpenProgram: () => void; onShutdown: () => void };

export default function DesktopStartMenu({ onOpenProgram, onShutdown }: Props) {
  return <section className="desktop-start-menu" role="dialog" aria-label="시작 메뉴">
    <h2>시작</h2>
    <button type="button" className="desktop-start-program" onClick={onOpenProgram}><span aria-hidden="true">PG</span><strong>PROXY : GATEKEEPER</strong></button>
    <div className="desktop-start-footer"><span>게스트</span><button type="button" className="desktop-shutdown" onClick={onShutdown}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2v10M6 5a9 9 0 1 0 12 0" /></svg>종료</button></div>
  </section>;
}
