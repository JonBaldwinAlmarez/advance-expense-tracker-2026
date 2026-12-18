import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOffIcon, Lock, Mail, User as UserIcon } from "lucide-react";
import { loginStyles } from "../assets/dummyStyles";
import { BASE_URL } from "../config/api";
import type { User } from "../types/user";

/* ---------- Types ---------- */

// Props passed in by the parent (App)
type LoginProps = {
  // Called after a successful login so the app can store the user in state
  onLogin?: (user: User, rememberMe: boolean, token: string) => void;
  // Base address of the API, without a trailing slash (e.g. .../api)
  API_URL?: string;
};

// Response from POST /user/login
type LoginResponse = {
  success: boolean;
  message?: string;
  user?: User;
  token?: string;
};

// Response from GET /user/me
type MeResponse = {
  success: boolean;
  message?: string;
  user?: User;
};

export default function Login({ onLogin, API_URL = BASE_URL }: LoginProps) {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  // Loads the logged-in user's profile (used when login didn't return one).
  // The /me endpoint answers { success, user }, so we return its .user field.
  const fetchProfile = async (token: string): Promise<User | null> => {
    const res = await axios.get<MeResponse>(`${API_URL}/user/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.user ?? null;
  };

  // Saves the login: localStorage if "Remember me" is ticked (survives closing
  // the browser), otherwise sessionStorage (cleared when the tab closes)
  const persistAuth = (user: User, token: string): void => {
    const storage = rememberMe ? localStorage : sessionStorage;
    const other = rememberMe ? sessionStorage : localStorage;

    try {
      // Remove any older login from the other storage so they can't conflict
      other.removeItem("token");
      other.removeItem("user");

      storage.setItem("token", token);
      storage.setItem("user", JSON.stringify(user));
    } catch (storageError) {
      console.error("Storage error", storageError);
    }
  };

  // Turns any error into a short message the user can read
  const getErrorMessage = (err: unknown): string => {
    if (axios.isAxiosError<{ message?: string }>(err)) {
      return err.response?.data?.message ?? err.message ?? "Login failed";
    }
    return err instanceof Error ? err.message : "Login failed";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // 1. Send the credentials (axios sets the JSON content type itself)
      const res = await axios.post<LoginResponse>(`${API_URL}/user/login`, {
        email: email.trim(),
        password,
      });

      const { token, user } = res.data;

      // 2. Use the user from the response, or load it with the token
      const profile: User | null =
        user ?? (token ? await fetchProfile(token) : null);

      if (!token || !profile) {
        setError("Unexpected response from the server");
        return;
      }

      // 3. Save the login and tell the app
      persistAuth(profile, token);
      onLogin?.(profile, rememberMe, token);

      // 4. Never keep the password in memory longer than needed
      setPassword("");

      // 5. Go to the dashboard
      navigate("/");

      // 4. Never keep the password in memory longer than needed
      setPassword("");
    } catch (err) {
      console.error("Login error:", err);
      setError(getErrorMessage(err));
    } finally {
      // Always re-enable the button, even after an error
      setIsLoading(false);
    }
  };

  return (
    <div className={loginStyles.pageContainer}>
      <div className={loginStyles.cardContainer}>
        {/* Header */}
        <div className={loginStyles.header}>
          <div className={loginStyles.avatar}>
            <UserIcon className="w-10 h-10 text-white" />
          </div>
          <h1 className={loginStyles.headerTitle}>Welcome!!!</h1>
          <p className={loginStyles.headerSubtitle}>
            Sign in to your expense tracker account
          </p>
        </div>

        <div className={loginStyles.formContainer}>
          {/* Error message */}
          {error && (
            <div className={loginStyles.errorContainer}>
              <div className={loginStyles.errorIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <span className={loginStyles.errorText}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div className="mb-6">
              <label htmlFor="email" className={loginStyles.label}>
                Email address
              </label>
              <div className={loginStyles.inputContainer}>
                <div className={loginStyles.inputIcon}>
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={loginStyles.input}
                  placeholder="example@something.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password with show/hide button */}
            <div className="mb-6">
              <label htmlFor="password" className={loginStyles.label}>
                Password
              </label>
              <div className={loginStyles.inputContainer}>
                <div className={loginStyles.inputIcon}>
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={loginStyles.passwordInput}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={loginStyles.passwordToggle}>
                  {showPassword ? (
                    <EyeOffIcon className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember me (optional, so it must NOT be required) */}
            <div className={loginStyles.checkboxContainer}>
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className={loginStyles.checkbox}
              />
              <label htmlFor="remember" className={loginStyles.checkboxLabel}>
                Remember Me
              </label>
            </div>

            {/* Submit button with loading spinner */}
            <button
              type="submit"
              disabled={isLoading}
              className={`${loginStyles.button} ${isLoading ? loginStyles.buttonDisabled : ""}`}>
              {isLoading ? (
                <>
                  <svg
                    className={loginStyles.spinner}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {/* Link to the sign-up page */}
          <div className={loginStyles.signUpContainer}>
            <p className={loginStyles.signUpText}>
              Don’t have an account?{" "}
              <Link to="/signup" className={loginStyles.signUpLink}>
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
