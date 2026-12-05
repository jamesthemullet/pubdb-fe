import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BrowseByCity from "./browse-by-city";

describe("BrowseByCity", () => {
  it("renders nothing when there are no cities", () => {
    const { container } = render(<BrowseByCity cities={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders a link per city, sorted alphabetically", () => {
    render(<BrowseByCity cities={["Manchester", "Leeds", "Newcastle upon Tyne"]} />);

    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Leeds",
      "Manchester",
      "Newcastle upon Tyne",
    ]);
    expect(links[2]).toHaveAttribute("href", "/pubs/in/newcastle-upon-tyne");
  });
});
