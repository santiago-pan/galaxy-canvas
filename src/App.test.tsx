import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the name and links", () => {
  render(<App />);
  expect(screen.getByText("Santiago Pan Carneiro")).toBeInTheDocument();
  expect(screen.getByText("LinkedIn")).toBeInTheDocument();
  expect(screen.getByText("GitHub")).toBeInTheDocument();
});
