import { useState } from "react";
import type { Stage } from "../types/stage";
import { briefingExamples } from "../data/briefingExamples";
import "../styles/briefing-examples.css";

export default function BriefingReasonExamples({ stage }: { stage: Stage }) {
  const [selected, setSelected] = useState(0);
  const examples = (briefingExamples[stage.day] ?? []).filter((example) => stage.reasons.some((reason) => reason.id === example.reason));
  const example = examples[selected] ?? examples[0];
  if (!example) return null;
  const reason = stage.reasons.find((item) => item.id === example.reason);
  return <section className="briefing-examples" aria-label="차단 사유별 요청 예시">
    <div className="briefing-example-tabs" role="group" aria-label="차단 사유 예시 선택">
      {examples.map((item, index) => <button type="button" key={item.reason} className={item === example ? "is-active" : ""} aria-pressed={item === example} onClick={() => setSelected(index)}>{item.tab}</button>)}
    </div>
    <div className="briefing-example-request" key={example.reason}>
      <div className="briefing-example-target"><strong>{example.method}</strong><code>{example.url}</code><span>예시</span></div>
      <pre>{example.lines.map((line, index) => <span className={example.highlight.includes(index) ? "is-evidence" : ""} key={index}>{line}{"\n"}</span>)}</pre>
    </div>
    <div className="briefing-example-result" aria-live="polite"><strong>⊘ 차단 · {reason?.label}</strong><p>{example.rule}</p></div>
  </section>;
}
