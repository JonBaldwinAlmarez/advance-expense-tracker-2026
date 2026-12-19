import React from "react";
import { signupStyles } from "../assets/dummyStyles";
import axios from "axios";

export default function Signup({
  API_URL = "http://localhost:4000",
  onSignup,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Loads the logged-in user's profile (used when login didn't return one).
  // The /me endpoint answers { success, user }, so we return its .user field.
  const fetchProfile = async (token: string): Promise<User | null> => {
    const res = await axios.get<MeResponse>(`${API_URL}/user/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.user ?? null;
  };

  const validateForm = () => {
    const newErrors = {};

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
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const res = axios.post(
        `${API_URL}/api/user/register`,
        {
          name,
          email,
          password,
        },
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (error) {
      console.error(error);
    }
  };

  return <div className={signupStyles.cardContainer}>Signup</div>;
}
