import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Eye,
  EyeClosed,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { signupStyles } from "../assets/dummyStyles";
import { BASE_URL } from "../config/api";
import type { User } from "../types/user";

/* ---------- Types ---------- */

// Props passed in by the parent (App)
type SignupProps = {
  // Called after a successful sign-up so the app can store the user in state
  onSignup?: (user: User, rememberMe: boolean, token: string) => void;
  // Base address of the API, without a trailing slash (e.g. .../api)
  API_URL?: string;
};

// Response from POST /user/register
type SignupResponse = {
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

// Error text for each field, plus one for errors from the server (api)
type FormErrors = {
  name?: string;
  email?: string;
  password?: string;
  api?: string;
};

// Must match the backend rule in registerUser
const MIN_PASSWORD_LENGTH = 8;

export default function Signup({ onSignup, API_URL = BASE_URL }: SignupProps) {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  // Loads the new user's profile (used when sign-up didn't return one).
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

  // Checks the form and stores one message per invalid field.
  // Returns true when everything is valid.
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Email is invalid";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Turns a failed request into form errors
  const getApiErrors = (err: unknown): FormErrors => {
    if (axios.isAxiosError<{ message?: string; errors?: FormErrors }>(err)) {
      const data = err.response?.data;
      if (data?.errors) return data.errors;
      return { api: data?.message ?? err.message };
    }
    return {
      api: err instanceof Error ? err.message : "An unexpected error occurred",
    };
  };

  // Border color for an input: red when its field has an error
  const borderClass = (hasError: boolean): string =>
    hasError ? "border-red-400" : "border-gray-200";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setErrors({});
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // 1. Create the account (await is required: without it res is a Promise)
      const res = await axios.post<SignupResponse>(`${API_URL}/user/register`, {
        name: name.trim(),
        email: email.trim(),
        password,
      });

      const { token, user } = res.data;

      // 2. Use the user from the response, or load it with the token
      const profile: User | null =
        user ?? (token ? await fetchProfile(token) : null);

      if (!token || !profile) {
        setErrors({ api: "Unexpected response from the server" });
        return;
      }

      // 3. Save the login and tell the app
      persistAuth(profile, token);
      onSignup?.(profile, rememberMe, token);

      // 4. Never keep the password in memory longer than needed
      setPassword("");

      // 5. Go to the dashboard
      navigate("/");
    } catch (err) {
      console.error("Signup error:", err);
      setErrors(getApiErrors(err));
    } finally {
      // Always re-enable the button, even after an error
      setIsLoading(false);
    }
  };

  return (
    <div className={signupStyles.pageContainer}>
      <div className={signupStyles.cardContainer}>
        {/* Header with back button */}
        <div className={signupStyles.header}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className={signupStyles.backButton}>
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className={signupStyles.avatar}>
            <UserIcon className="w-10 h-10 text-white" />
          </div>

          <h1 className={signupStyles.headerTitle}>Create account</h1>
          <p className={signupStyles.headerSubtitle}>
            Join expense tracker to manage your expenses
          </p>
        </div>

        <div className={signupStyles.formContainer}>
          {/* Error from the server */}
          {errors.api && <p className={signupStyles.apiError}>{errors.api}</p>}

          {/* noValidate: we show our own messages instead of the browser's */}
          <form onSubmit={handleSubmit} noValidate>
            {/* Full name */}
            <div className="mb-6">
              <label htmlFor="name" className={signupStyles.label}>
                Full Name
              </label>
              <div className={signupStyles.inputContainer}>
                <div className={signupStyles.inputIcon}>
                  <UserIcon className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`${signupStyles.input} ${borderClass(!!errors.name)}`}
                  placeholder="Your Name"
                  autoComplete="name"
                />
              </div>
              {errors.name && (
                <p className={signupStyles.fieldError}>{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div className="mb-6">
              <label htmlFor="email" className={signupStyles.label}>
                Email
              </label>
              <div className={signupStyles.inputContainer}>
                <div className={signupStyles.inputIcon}>
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${signupStyles.input} ${borderClass(!!errors.email)}`}
                  placeholder="example@something.com"
                  autoComplete="email"
                />
              </div>
              {errors.email && (
                <p className={signupStyles.fieldError}>{errors.email}</p>
              )}
            </div>

            {/* Password with show/hide button */}
            <div className="mb-6">
              <label htmlFor="password" className={signupStyles.label}>
                Password
              </label>
              <div className={signupStyles.inputContainer}>
                <div className={signupStyles.inputIcon}>
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${signupStyles.passwordInput} ${borderClass(!!errors.password)}`}
                  placeholder="Password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={signupStyles.passwordToggle}>
                  {showPassword ? (
                    <Eye className="w-5 h-5" />
                  ) : (
                    <EyeClosed className="w-5 h-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className={signupStyles.fieldError}>{errors.password}</p>
              )}
            </div>

            {/* Remember me (optional) */}
            <div className={signupStyles.checkboxContainer}>
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className={signupStyles.checkbox}
              />
              <label className={signupStyles.checkboxLabel} htmlFor="remember">
                Remember me
              </label>
            </div>

            {/* Submit button with loading spinner */}
            <button
              type="submit"
              disabled={isLoading}
              className={`${signupStyles.button} ${isLoading ? signupStyles.buttonDisabled : ""}`}>
              {isLoading ? (
                <>
                  <svg
                    className={signupStyles.spinner}
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* Link back to the login page */}
          <div className={signupStyles.signInContainer}>
            <p className={signupStyles.signInText}>
              Already have an account?{" "}
              <Link to="/login" className={signupStyles.signInLink}>
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
