export default {
  page: {
    minHeight: "100dvh",
    background: "#F8F6F1",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "clamp(12px, 5vw, 24px)",
    overflowY: "auto",
  },

  card: {
    width: "100%",
    maxWidth: 430,
    background: "#FFFFFF",
    padding: "clamp(24px, 8vw, 36px) clamp(18px, 7vw, 34px)",
    borderRadius: 28,
    border: "1px solid #E4DCC8",
    boxShadow: "0 18px 45px rgba(0,0,0,0.08)",
    textAlign: "center",
  },

  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: "50%",
    background: "#F1C84B",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 20px",
  },

  title: {
    margin: 0,
    color: "#111827",
    fontSize: "clamp(26px, 9vw, 32px)",
    fontWeight: 900,
    lineHeight: 1.2,
  },

  subtitle: {
    marginTop: 10,
    marginBottom: 28,
    color: "#7A7A7A",
    fontSize: 17,
    fontWeight: 500,
  },

  inputBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#F8F6F1",
    border: "1px solid #E4DCC8",
    borderRadius: 16,
    padding: "0 14px",
    marginTop: 16,
  },

  input: {
    width: "100%",
    height: 54,
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: 16,
    color: "#111827",
  },

  button: {
    width: "100%",
    height: 56,
    marginTop: 24,
    border: "none",
    borderRadius: 16,
    background: "#F1C84B",
    color: "#111827",
    fontSize: 18,
    fontWeight: 900,
    cursor: "pointer",
  },

  error: {
    marginTop: 14,
    color: "#DC2626",
    fontSize: 14,
    fontWeight: 700,
  },

  textButton: {
    border: 0,
    background: "transparent",
    color: "#4B5563",
    cursor: "pointer",
    padding: "8px 4px",
  },

  footerText: {
    marginTop: 20,
    color: "#8D8D8D",
    fontSize: 14,
    fontWeight: 500,
  },
};
