import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the portfolio with contact links and projects", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { level: 1, name: /Santiago\s*Pan Carneiro/ })
  ).toBeInTheDocument();
  expect(screen.getAllByText("Email me")[0]).toHaveAttribute(
    "href",
    "mailto:santi.pan@gmail.com"
  );
  expect(screen.getAllByText("LinkedIn").length).toBeGreaterThan(0);
  expect(screen.getByText("Voyage")).toBeInTheDocument();
  expect(screen.getByText("Orchestra")).toBeInTheDocument();
  expect(screen.getByText("The Band")).toBeInTheDocument();
  expect(screen.getByText("Spantify")).toBeInTheDocument();
  expect(screen.getByText("Learn with Edu")).toBeInTheDocument();
  expect(screen.getByText("One Pan Family Games")).toBeInTheDocument();
});
