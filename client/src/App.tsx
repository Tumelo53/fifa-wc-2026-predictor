import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Home } from "./pages/Home";
import { Predictor } from "./pages/Predictor";
import { Groups } from "./pages/Groups";
import { Bracket } from "./pages/Bracket";
import { AIPredictions } from "./pages/AIPredictions";
import { BracketBuilder } from "./pages/BracketBuilder";
import { Login } from "./pages/Login";

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-offwhite">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/predictor" element={<Predictor />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/bracket" element={<Bracket />} />
          <Route path="/builder" element={<BracketBuilder />} />
          <Route path="/ai-predictions" element={<AIPredictions />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
