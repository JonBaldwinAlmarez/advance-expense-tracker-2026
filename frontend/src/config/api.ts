// One place for the API address. Set VITE_API_URL in frontend/.env for other
// environments (for example production); localhost is the development default.
export const BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "http://localhost:4000/api";
