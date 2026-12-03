import { useState } from "react";

const steps = [
  { title: "요청 선택" },
  { title: "정보 확인" },
  { title: "결과 제출" },
];

export default function BriefingWalkthrough() {
  const [step, setStep] = useState(0);
  return <section className="briefing-guide" aria-label="게임 진행 방법">
    <div className={`briefing-demo demo-step-${step}`} aria-hidden="true">
      <div className="demo-queue"><span>REQUEST QUEUE</span><i>GET <b>/dashboard</b></i><i>POST <b>/login</b></i><i>GET <b>/search</b></i></div>
      <div className="demo-arrow">→</div>
      <div className="demo-detail"><span>SELECTED REQUEST</span><strong>portal.gatekeeper.test</strong><div className="demo-tabs"><i>Overview</i><i>Headers</i><i>Body</i></div><div className="demo-data"><span /><span /><span /></div><div className="demo-actions"><i>✓ 승인</i><i>⊘ 차단</i></div></div>
    </div>
    <div className="briefing-steps" role="group" aria-label="진행 방법 단계">
      {steps.map((item, index) => <button type="button" className={step === index ? "is-active" : ""} aria-pressed={step === index} key={item.title} onClick={() => setStep(index)}><span>{index + 1}</span>{item.title}</button>)}
    </div>
  </section>;
}
