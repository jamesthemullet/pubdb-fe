import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MorePubsInCity from "./MorePubsInCity";

describe("MorePubsInCity", () => {
  it("links to the city page with a slugified city name", () => {
    render(<MorePubsInCity city="Newcastle upon Tyne" />);

    const link = screen.getByRole("link", { name: /more pubs in newcastle upon tyne/i });
    expect(link).toHaveAttribute("href", "/pubs/in/newcastle-upon-tyne");
  });

  it("renders nothing when the city is blank", () => {
    const { container } = render(<MorePubsInCity city="   " />);

    expect(container).toBeEmptyDOMElement();
  });
});
