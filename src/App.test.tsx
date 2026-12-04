import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the profile card with contact links", () => {
  render(<App />);
  expect(screen.getByText("Santiago Pan Carneiro")).toBeInTheDocument();
  expect(screen.getByText("Email me")).toHaveAttribute(
    "href",
    "mailto:santi.pan@gmail.com"
  );
  expect(screen.getByText("Download CV")).toBeInTheDocument();
  expect(screen.getByText("LinkedIn")).toBeInTheDocument();
  expect(screen.getByText("GitHub")).toBeInTheDocument();
});
