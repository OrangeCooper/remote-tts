import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Backdrop } from "./components/Backdrop";
import { HomePage } from "./pages/HomePage";
import { ListenerPage } from "./pages/ListenerPage";
import { SenderPage } from "./pages/SenderPage";

type Screen = "home" | "listener" | "sender";

export default function App() {
  const initialRoomCode = useMemo(() => new URLSearchParams(window.location.search).get("room") || "", []);
  const [screen, setScreen] = useState<Screen>(initialRoomCode ? "sender" : "home");

  const navigate = (next: Screen) => {
    setScreen(next);
    if (next === "home") {
      const url = new URL(window.location.href);
      url.search = "";
      window.history.replaceState(null, "", url);
    }
  };

  return (
    <>
      <Backdrop />
      <AnimatePresence mode="wait">
        {screen === "home" ? <HomePage key="home" onListen={() => navigate("listener")} onSend={() => navigate("sender")} /> : null}
        {screen === "listener" ? <ListenerPage key="listener" onHome={() => navigate("home")} /> : null}
        {screen === "sender" ? <SenderPage key="sender" initialCode={initialRoomCode} onHome={() => navigate("home")} /> : null}
      </AnimatePresence>
    </>
  );
}
