import { mockStage } from "../mocks/stage";
import "../styles/briefing.css";

type BriefingScreenProps = {
  onStart: () => void;
};

export default function BriefingScreen({ onStart }: BriefingScreenProps) {
  const stage = mockStage;

  return (
    <main className="briefing-screen">
      <section className="briefing-card">
        <p className="briefing-day">DAY {String(stage.day).padStart(2, "0")}</p>

        <h1>{stage.title}</h1>

        <h2>오늘의 업무</h2>
        <ul>
          {stage.briefing.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <h2>보안 정책</h2>
        <ul>
          {stage.policy.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <button className="start-btn" type="button" onClick={onStart}>
          업무 시작
        </button>
      </section>
    </main>
  );
}
