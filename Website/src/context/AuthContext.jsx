import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { customerApi } from "../services/api";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// Old mock logins stored these; real sessions use the token below.
const LEGACY_KEYS = ["boutique-user", "boutique-admin"];
const TOKEN_KEY = "boutique-customer-token";

// "Remember me" keeps the session in localStorage; otherwise it ends with the browser session.
const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const rememberedToken = () => {
  try {
    return !!localStorage.getItem(TOKEN_KEY);
  } catch {
    return true;
  }
};

const saveToken = (token, remember) => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable: the session just won't persist */
  }
};

// Backend customer -> the shape the pages use.
export const toUser = (c) => ({
  id: c._id,
  name: c.customer_name,
  email: c.customer_email,
  mobile: c.customer_number,
  verified: !!c.is_verified,
  joined: c.createdAt,
  avatar: null,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  // True until a saved session has been checked with the backend.
  const [checking, setChecking] = useState(() => !!readToken());

  const startSession = useCallback((customer, newToken, remember = true) => {
    saveToken(newToken, remember);
    setToken(newToken);
    setUser(toUser(customer));
  }, []);

  const clearSession = useCallback(() => {
    saveToken(null);
    setToken(null);
    setUser(null);
  }, []);

  // Restore a saved session, and drop the old mock "logged in" flags.
  useEffect(() => {
    try {
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    const saved = readToken();
    if (!saved) return;
    customerApi
      .me(saved)
      .then((c) => {
        setToken(saved);
        setUser(toUser(c));
      })
      .catch((error) => {
        // Only a rejected token ends the session; a network blip keeps it for next time.
        if (error.status === 401 || error.status === 403) saveToken(null);
      })
      .finally(() => setChecking(false));
  }, []);

  // Called when the backend rejects the token mid-session (blocked account, password changed elsewhere).
  const expireSession = useCallback(
    (message = "Your session has expired. Please sign in again.") => {
      clearSession();
      toast.info(message);
    },
    [clearSession]
  );

  // Real login against the backend. Resolves true on success; shows the backend's message otherwise.
  const login = async ({ email, password, remember = true }) => {
    if (!email || !password) {
      toast.error("Please enter email and password");
      return false;
    }
    try {
      const { customer, token: newToken } = await customerApi.login({ email: email.trim(), password });
      startSession(customer, newToken, remember);
      toast.success(`Welcome back, ${customer.customer_name.split(" ")[0]}!`);
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const register = async ({ name, email, mobile, password, confirmPassword }) => {
    if (!name || !email || !mobile || !password) {
      toast.error("Please fill all required fields");
      return false;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return false;
    }
    try {
      const { customer, token: newToken } = await customerApi.register({
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        password,
        confirmPassword,
      });
      startSession(customer, newToken, true);
      toast.success("Account created successfully!");
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  /**
   * Save profile changes. A password change signs out every existing session on the backend,
   * so this one signs in again with the new password to stay logged in.
   */
  const updateProfile = async ({ name, email, mobile, password, currentPassword }) => {
    const body = { customer_name: name, customer_email: email, customer_number: mobile };
    if (password) Object.assign(body, { password, current_password: currentPassword });
    const customer = await customerApi.update(token, body);
    if (password) {
      const fresh = await customerApi.login({ email: customer.customer_email, password });
      startSession(fresh.customer, fresh.token, rememberedToken());
    } else {
      setUser(toUser(customer));
    }
    return customer;
  };

  const logout = () => {
    clearSession();
    toast.info("Logged out");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        startSession,
        updateProfile,
        expireSession,
        isAuthenticated: !!user,
        checking,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
