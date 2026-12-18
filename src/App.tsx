import { useRef } from "react";
import FlightGalaxy from "./FlightGalaxy";
import Page from "./Page";

function App() {
  const speedFillRef = useRef<HTMLDivElement>(null);
  const speedTextRef = useRef<HTMLSpanElement>(null);
  return (
    <>
      <FlightGalaxy speedFillRef={speedFillRef} speedTextRef={speedTextRef} />
      <Page speedFillRef={speedFillRef} speedTextRef={speedTextRef} />
    </>
  );
}

export default App;
