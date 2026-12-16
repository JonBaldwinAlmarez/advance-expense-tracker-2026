import axios from "axios";

// Logs an error, showing the server's message for Axios errors
export const logError = (label: string, err: unknown): void => {
  if (axios.isAxiosError(err)) {
    console.error(label, err.response?.data ?? err.message);
  } else {
    console.error(label, err);
  }
};
