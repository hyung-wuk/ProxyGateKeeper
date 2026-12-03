import { useState } from "react";
import type { HttpRequest } from "../types/request";
import "../styles/request-tab.css";

const tabs = [
  "Overview",
  "Headers",
  "Body",
  "Cookies",
  "History",
  "Raw",
] as const;

type RequestTab = (typeof tabs)[number];

type RequestTabsProps = {
  request: HttpRequest;
};

export default function RequestTabs({ request }: RequestTabsProps) {
  const [activeTab, setActiveTab] = useState<RequestTab>("Overview");

  function getContent() {
    switch (activeTab) {
      case "Headers":
        return JSON.stringify(request.headers, null, 2);

      case "Body":
        return request.body || "요청 본문이 없습니다.";

      case "Cookies":
        return Object.keys(request.cookies).length > 0
          ? JSON.stringify(request.cookies, null, 2)
          : "전송된 쿠키가 없습니다.";

      case "History":
        return request.history.length > 0
          ? request.history.join("\n")
          : "이전 요청 기록이 없습니다.";

      case "Raw":
        return request.rawRequest;

      default:
        return "";
    }
  }

  return (
    <div className="request-tabs">
      <div
        className="request-tab-buttons"
        role="group"
        aria-label="요청 추가 정보"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "is-active" : ""}
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="request-tab-content">
        {activeTab === "Overview" ? (
          <div className="request-overview" />
        ) : (
          <pre>{getContent()}</pre>
        )}
      </div>
    </div>
  );
}
