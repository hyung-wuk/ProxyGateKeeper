import type { HttpRequest, RequestSummary } from "../types/request";

const requestSummaries: RequestSummary[] = [
  {
    id: "REQ-00421",
    sequenceNo: 1,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/dashboard",
    params: {},
  },
  {
    id: "REQ-00422",
    sequenceNo: 2,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/api/products",
    params: {
      category: "books",
    },
  },
  {
    id: "REQ-00423",
    sequenceNo: 3,
    host: "portal.gatekeeper.test",
    method: "POST",
    url: "/api/comments",
    params: {},
  },
  {
    id: "REQ-00424",
    sequenceNo: 4,
    host: "static-gatekeeper.test",
    method: "GET",
    url: "/assets/app.css",
    params: { v: "1.4.2" },
  },
  {
    id: "REQ-00425",
    sequenceNo: 5,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/api/download",
    params: { file: "guide.pdf" },
  },
  {
    id: "REQ-00426",
    sequenceNo: 6,
    host: "portal.gatekeeper.test",
    method: "POST",
    url: "/login",
    params: {},
  },
  {
    id: "REQ-00427",
    sequenceNo: 7,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/admin/users",
    params: { page: "1" },
  },
  {
    id: "REQ-00428",
    sequenceNo: 8,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/admin/audit",
    params: { date: "2026-12-01" },
  },
  {
    id: "REQ-00429",
    sequenceNo: 9,
    host: "uploads.external-drop.test",
    method: "POST",
    url: "/upload",
    params: {},
  },
  {
    id: "REQ-00430",
    sequenceNo: 10,
    host: "portal.gatekeeper.test",
    method: "GET",
    url: "/knowledge/search",
    params: { q: "보안 가이드" },
  },
];

export const mockRequests: HttpRequest[] = requestSummaries.map((request) => {
  const headers: Record<string, string> = {
    Host: request.host,
    "User-Agent": "Gatekeeper-Training/1.0",
    "X-User-Role": "USER",
  };

  const body =
    request.method === "POST"
      ? JSON.stringify({ message: "모의 요청 본문" }, null, 2)
      : "";

  if (request.method === "POST") {
    headers["Content-Type"] = "application/json";
  }

  const query = new URLSearchParams(request.params).toString();
  const path = request.url + (query ? `?${query}` : "");

  const rawRequest = [
    `${request.method} ${path} HTTP/1.1`,
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    "",
    body,
  ].join("\n");

  return {
    ...request,
    headers,
    body,
    cookies: {},
    history: [],
    rawRequest,
  };
});
