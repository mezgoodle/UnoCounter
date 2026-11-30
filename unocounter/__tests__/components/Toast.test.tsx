import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import Toast from "../../app/components/Toast";

describe("Toast Component", () => {
  test("renders nothing when message is null", () => {
    const { container } = render(<Toast message={null} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders message when provided", () => {
    render(<Toast message="Results copied to clipboard!" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Results copied to clipboard!",
    );
    expect(
      screen.queryByRole("button", { name: /dismiss notification/i }),
    ).not.toBeInTheDocument();
  });

  test("calls onDismiss when dismiss button is clicked", () => {
    const onDismiss = jest.fn();
    render(<Toast message="Results copied to clipboard!" onDismiss={onDismiss} />);

    fireEvent.click(
      screen.getByRole("button", { name: /dismiss notification/i }),
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
