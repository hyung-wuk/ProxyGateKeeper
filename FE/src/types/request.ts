export type RequestSummary = {
  id: string;
  sequenceNo: number;
  host: string;
  method: "GET" | "POST";
  url: string;
  params: Record<string, string>;
};

export type HttpRequest = RequestSummary & {
  headers: Record<string, string>;
  body: string;
  cookies: Record<string, string>;
  history: string[];
  rawRequest: string;
};
