import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import { apiGet, apiPost } from "../../api/client";

// Matches the orchestrator's Lang type (en/hi/bn) plus "auto" (detect from what's typed) - same
// three languages the underlying engine already answers in, just not previously shown anywhere.
const LANGS = [
    { value: "auto", label: "Auto" },
    { value: "en", label: "EN" },
    { value: "hi", label: "हिं" },
    { value: "bn", label: "বাং" },
];

// A small floating assistant chat widget, present on every page (mounted once in App.js).
// Off by default: checks GET /assistant/status once on mount and renders nothing at all unless
// the backend says it's enabled (ASSISTANT_UI_ENABLED=on) - same invisible-unless-flagged-on
// behaviour as the API route itself. No existing page/layout is otherwise touched.
export default function AssistantChat() {
    const [enabled, setEnabled] = useState(false);
    const [open, setOpen] = useState(false);
    const [question, setQuestion] = useState("");
    const [lang, setLang] = useState("auto");
    const [messages, setMessages] = useState([]); // { from: "user" | "assistant", text }
    const [busy, setBusy] = useState(false);
    const listEndRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        apiGet("/assistant/status")
            .then((data) => { if (!cancelled) setEnabled(!!data?.enabled); })
            .catch(() => { if (!cancelled) setEnabled(false); });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, busy]);

    if (!enabled) return null;

    const send = async () => {
        const text = question.trim();
        if (!text || busy) return;
        setMessages((prev) => [...prev, { from: "user", text }]);
        setQuestion("");
        setBusy(true);
        try {
            const data = await apiPost("/assistant/ask", { question: text, lang });
            const notes = Array.isArray(data?.notes) && data.notes.length ? ` (${data.notes.join(" ")})` : "";
            setMessages((prev) => [...prev, { from: "assistant", text: `${data?.text || "No answer."}${notes}` }]);
        } catch (error) {
            setMessages((prev) => [...prev, { from: "assistant", text: error.message || "Assistant is unavailable right now." }]);
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            {open && (
                <Box
                    sx={{
                        position: "fixed",
                        right: 24,
                        bottom: 88,
                        width: 340,
                        maxHeight: 440,
                        // Phones: fit the screen and clear the floating button.
                        "@media (max-width:767px)": {
                            right: 12,
                            left: 12,
                            width: "auto",
                            bottom: 144,
                            maxHeight: "60vh",
                        },
                        display: "flex",
                        flexDirection: "column",
                        bgcolor: "#fff",
                        borderRadius: 2,
                        boxShadow: 6,
                        zIndex: 1300,
                        overflow: "hidden",
                    }}
                >
                    <Box sx={{ px: 2, py: 1.25, bgcolor: "#1E293B", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Audit & CAPA Assistant</Typography>
                        <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: "#fff" }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>
                    <Box sx={{ px: 1.5, py: 0.75, borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography variant="caption" sx={{ color: "#64748B" }}>Language:</Typography>
                        <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={lang}
                            onChange={(_e, v) => { if (v) setLang(v); }}
                            sx={{ "& .MuiToggleButton-root": { px: 1, py: 0.25, fontSize: "0.7rem" } }}
                        >
                            {LANGS.map((l) => (
                                <ToggleButton key={l.value} value={l.value}>{l.label}</ToggleButton>
                            ))}
                        </ToggleButtonGroup>
                    </Box>
                    <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
                        {messages.length === 0 && (
                            <Typography variant="body2" sx={{ color: "#64748B" }}>
                                Ask about audits, CAPAs or findings - e.g. "How many audits am I assigned to right now?"
                            </Typography>
                        )}
                        {messages.map((m, i) => (
                            <Box
                                key={i}
                                sx={{
                                    alignSelf: m.from === "user" ? "flex-end" : "flex-start",
                                    bgcolor: m.from === "user" ? "#2563EB" : "#F1F5F9",
                                    color: m.from === "user" ? "#fff" : "#0F172A",
                                    px: 1.5,
                                    py: 1,
                                    borderRadius: 2,
                                    maxWidth: "85%",
                                }}
                            >
                                <Typography variant="body2">{m.text}</Typography>
                            </Box>
                        ))}
                        {busy && <CircularProgress size={18} sx={{ alignSelf: "flex-start" }} />}
                        <div ref={listEndRef} />
                    </Box>
                    <Box sx={{ display: "flex", gap: 0.5, p: 1, borderTop: "1px solid #E2E8F0" }}>
                        <TextField
                            size="small"
                            fullWidth
                            placeholder="Type a question..."
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                            disabled={busy}
                        />
                        <IconButton color="primary" onClick={send} disabled={busy || !question.trim()}>
                            <SendIcon fontSize="small" />
                        </IconButton>
                    </Box>
                </Box>
            )}
            <IconButton
                onClick={() => setOpen((v) => !v)}
                sx={{
                    position: "fixed",
                    right: 24,
                    bottom: 24,
                    width: 56,
                    height: 56,
                    // Phones: sit above the sticky Save / Generate bar.
                    "@media (max-width:767px)": {
                        right: 12,
                        bottom: 84,
                        width: 48,
                        height: 48,
                    },
                    bgcolor: "#2563EB",
                    color: "#fff",
                    boxShadow: 6,
                    zIndex: 1300,
                    "&:hover": { bgcolor: "#1D4ED8" },
                }}
            >
                {open ? <CloseIcon /> : <ChatBubbleOutlineIcon />}
            </IconButton>
        </>
    );
}
