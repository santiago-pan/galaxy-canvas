import { useEffect, useState } from "react";
import "./App.css";
import CanvasGalaxy from "./CanvasGalaxy";
import FlightGalaxy from "./FlightGalaxy";

function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  return hash;
}

function App() {
  const hash = useHash();

  if (hash === "#fly") {
    return <FlightGalaxy />;
  }

  return (
    <div className="App">
      <div className="overlay">
        <div className="container">
          <div className="box">
            <h1>Santiago Pan Carneiro</h1>
            <p>This galaxy is randomly generated and rendered on canvas.</p>
            <a
              href="https://www.linkedin.com/in/santiagopancarneiro"
              rel="noreferrer"
              target="_blank"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/santiago-pan"
              rel="noreferrer"
              target="_blank"
            >
              GitHub
            </a>
            <a href="#fly">Fly through it</a>
          </div>
        </div>
      </div>
      <CanvasGalaxy></CanvasGalaxy>
    </div>
  );
}

export default App;
