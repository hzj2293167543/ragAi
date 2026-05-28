import axios, { type AxiosError } from "axios";

export class ApiError extends Error {
  status: number;
  detail?: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 10000,
});

function messageForAxiosError(error: AxiosError<{ message?: string }>): string {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  const status = error.response?.status ?? 0;
  if (status > 0) {
    return "请求失败，请稍后重试。";
  }
  if (error.code === "ECONNABORTED") {
    return "请求超时，请稍后重试。（RAG 含两次 LLM 调用，耗时可能超过 10 秒）";
  }
  if (error.code === "ERR_NETWORK") {
    return "无法连接 API，请确认 apps/api 已在 3000 端口启动。";
  }
  return "网络连接失败，请稍后重试。";
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status ?? 0;
    return Promise.reject(new ApiError(messageForAxiosError(error), status, error.response?.data));
  },
);
