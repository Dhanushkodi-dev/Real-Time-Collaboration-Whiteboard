import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Whiteboard from "./pages/Whiteboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:roomId" element={<Whiteboard />} />
        {/* Fallback */}
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}
