import { useState } from "react";

import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import InputAdornment from "@mui/material/InputAdornment";

import { useAuth } from "src/auth";
import { getErrorMessage } from "src/lib/api-client";
import loginImage from "src/assets/images/login.jfif";

import { Iconify } from "src/components/iconify";

export function SignInView() {
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const value = identifier.trim();
    const credentials = value.includes("@")
      ? { email: value }
      : { mobile: value };

    try {
      await login({ ...credentials, password });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    // Fixed full-screen wrapper: escapes the auth layout card so the
    // split design can use the whole viewport.
    <Box
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: (theme) => theme.zIndex.modal,
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        bgcolor: "background.default",
        overflowY: "auto",
      }}
    >
      {/* Left: image panel (desktop only) */}
      <Box
        sx={{
          display: { xs: "none", md: "block" },
          position: "relative",
          flex: "1 1 50%",
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        <Box
          component="img"
          src={loginImage}
          alt="Welcome"
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
          }}
        />

        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            p: { md: 5, lg: 8 },
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.7) 100%)",
          }}
        >
          <Typography
            variant="h3"
            sx={{ color: "#fff", fontWeight: 700, mb: 2 }}
          >
            Welcome Back
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: "rgba(255,255,255,0.85)",
              maxWidth: 440,
              lineHeight: 1.8,
            }}
          >
            Sign in to access your account and manage your workspace securely.
          </Typography>
        </Box>
      </Box>

      {/* Right: form panel */}
      <Box
        sx={{
          flex: "1 1 50%",
          minWidth: 0,
          minHeight: { xs: "100%", md: "auto" },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 3, sm: 5, lg: 8 },
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 440 }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 1.5,
              mb: 5,
            }}
          >
            <Typography variant="h4" fontWeight={700}>
              Sign in
            </Typography>

            <Typography
              variant="body2"
              sx={{ color: "text.secondary", textAlign: "center" }}
            >
              Staff and admin accounts only
            </Typography>
          </Box>

          <Box
            component="form"
            noValidate
            onSubmit={handleSubmit}
            sx={{ display: "flex", flexDirection: "column", width: "100%" }}
          >
            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <TextField
              fullWidth
              required
              autoFocus
              name="identifier"
              label="Email or mobile"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              sx={{ mb: 3 }}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              fullWidth
              required
              name="password"
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              sx={{ mb: 3 }}
              slotProps={{
                inputLabel: { shrink: true },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        edge="end"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        <Iconify
                          icon={
                            showPassword
                              ? "solar:eye-bold"
                              : "solar:eye-closed-bold"
                          }
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button
              fullWidth
              size="large"
              type="submit"
              color="inherit"
              variant="contained"
              loading={submitting}
              disabled={!identifier.trim() || !password || submitting}
              sx={{ py: 1.5, fontWeight: 700, textTransform: "none" }}
            >
              Sign in
            </Button>
          </Box>

          <Typography
            variant="caption"
            sx={{
              display: "block",
              mt: 4,
              textAlign: "center",
              color: "text.secondary",
            }}
          >
            Secure access for authorized staff and administrators.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
