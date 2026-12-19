import React from "react";
import { signupStyles } from "../assets/dummyStyles";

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

  return <div className={signupStyles.cardContainer}>Signup</div>;
}
