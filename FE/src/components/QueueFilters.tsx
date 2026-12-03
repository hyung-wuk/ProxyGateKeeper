import type { QueueFilter } from "../utils/queueFilter";

type Props = { value: QueueFilter; received: number; processed: number; onChange: (value: QueueFilter) => void };

export default function QueueFilters({ value, received, processed, onChange }: Props) {
  const options = [
    { id: "all", label: "전체", count: received },
    { id: "processed", label: "처리 완료", count: processed },
    { id: "pending", label: "미처리", count: received - processed },
  ] as const;
  return <div className="queue-filters" role="group" aria-label="요청 큐 필터">
    {options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} className={value === option.id ? "is-active" : ""} onClick={() => onChange(option.id)}>{option.label}<span>{option.count}</span></button>)}
  </div>;
}
