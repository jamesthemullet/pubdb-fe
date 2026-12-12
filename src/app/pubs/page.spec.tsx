import { fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/contexts/AuthContext";

import { clearPubsResponseCache } from "@/lib/pubsResponseCache";
import Pubs from "./page";

function render(ui: ReactElement) {
	return rtlRender(<AuthProvider>{ui}</AuthProvider>);
}

vi.mock("next/link", () => ({
	default: ({
		href,
		children,
	}: {
		href: string;
		children: React.ReactNode;
	}) => <a href={href}>{children}</a>,
}));

const mockSearchParams = new Map<string, string>();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
	useSearchParams: () => ({
		get: (key: string) => mockSearchParams.get(key) ?? null,
	}),
}));

function jsonResponse(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { "content-type": "application/json" },
	});
}

const AUTHED_USER = { email: "alice@example.com" };

function mockAuthedFetch(
	pubsHandler: (url: string) => Response | Promise<Response>,
) {
	return vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
		const url = input as string;
		if (url.includes("/api/auth/me")) {
			return Promise.resolve(jsonResponse(AUTHED_USER));
		}
		return Promise.resolve(pubsHandler(url));
	});
}

const SAMPLE_PUBS = [
	{ id: "1", name: "The Harp", city: "London", address: "47 Chandos Place", country: "GB" },
	{ id: "2", name: "The Crown", city: "Manchester", address: "5 Crown Street", country: "GB" },
	{ id: "3", name: "Blue Anchor", city: "London", address: "13 Lower Mall", country: "GB" },
];

describe("Pubs page", () => {
	const originalEnv = process.env;

	beforeEach(() => {
		vi.restoreAllMocks();
		process.env = { ...originalEnv };
		process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000";
		localStorage.clear();
		clearPubsResponseCache();
		mockSearchParams.clear();
	});

	afterEach(() => {
		process.env = originalEnv;
		localStorage.clear();
	});

	it("shows loading state initially", () => {
		vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));

		render(<Pubs />);

		expect(screen.getByText("Loading pubs…")).toBeInTheDocument();
	});

	it("renders a list of pubs after fetch succeeds", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

		render(<Pubs />);

		expect(await screen.findByText("The Harp")).toBeInTheDocument();
		expect(screen.getByText("The Crown")).toBeInTheDocument();
		expect(screen.getByText("Blue Anchor")).toBeInTheDocument();
	});

	it("renders pub links pointing to the correct detail pages", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

		render(<Pubs />);

		const harpLink = await screen.findByRole("link", { name: "The Harp" });
		expect(harpLink).toHaveAttribute("href", "/pubs/1");
	});

	it("shows empty state when no pubs are returned", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: [] }));

		render(<Pubs />);

		expect(
			await screen.findByText("No pubs found."),
		).toBeInTheDocument();
	});

	it("shows error message when fetch fails with HTTP error", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ error: "Internal server error" }, 500));

		render(<Pubs />);

		expect(await screen.findByText(/Error loading pubs/)).toBeInTheDocument();
	});

	it("shows error message when fetch throws a network error", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(
			new Error("Network failure"),
		);

		render(<Pubs />);

		expect(
			await screen.findByText(/Error loading pubs: Network failure/),
		).toBeInTheDocument();
	});

	it("renders Try again button on error", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("timeout"));

		render(<Pubs />);

		expect(
			await screen.findByRole("button", { name: "Try again" }),
		).toBeInTheDocument();
	});

	it("shows the Add pub link when pubs are loaded", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

		render(<Pubs />);

		const addPubLink = await screen.findByRole("link", { name: /add pub/i });
		expect(addPubLink).toHaveAttribute("href", "/add-pub");
	});

	describe("search filtering", () => {
		it("filters pubs by name after debounce", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
				const search = new URL(url as string, "http://localhost").searchParams.get("search") ?? "";
				const filtered = SAMPLE_PUBS.filter((p) =>
					p.name.toLowerCase().includes(search.toLowerCase()),
				);
				return Promise.resolve(jsonResponse({ data: filtered }));
			});

			render(<Pubs />);

			await screen.findByText("The Harp");

			const searchInput = screen.getByPlaceholderText(
				/search by name, city/i,
			);
			fireEvent.change(searchInput, { target: { value: "harp" } });

			await waitFor(() => {
				expect(screen.getByText("The Harp")).toBeInTheDocument();
				expect(screen.queryByText("The Crown")).not.toBeInTheDocument();
				expect(screen.queryByText("Blue Anchor")).not.toBeInTheDocument();
			});
		});

		it("filters pubs by city", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
				const search = new URL(url as string, "http://localhost").searchParams.get("search") ?? "";
				const filtered = SAMPLE_PUBS.filter((p) =>
					p.city.toLowerCase().includes(search.toLowerCase()),
				);
				return Promise.resolve(jsonResponse({ data: filtered }));
			});

			render(<Pubs />);

			await screen.findByText("The Harp");

			const searchInput = screen.getByPlaceholderText(
				/search by name, city/i,
			);
			fireEvent.change(searchInput, { target: { value: "manchester" } });

			await waitFor(() => {
				expect(screen.getByText("The Crown")).toBeInTheDocument();
				expect(screen.queryByText("The Harp")).not.toBeInTheDocument();
				expect(screen.queryByText("Blue Anchor")).not.toBeInTheDocument();
			});
		});

		it("filters pubs by address", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
				const search = new URL(url as string, "http://localhost").searchParams.get("search") ?? "";
				const filtered = SAMPLE_PUBS.filter((p) =>
					p.address.toLowerCase().includes(search.toLowerCase()),
				);
				return Promise.resolve(jsonResponse({ data: filtered }));
			});

			render(<Pubs />);

			await screen.findByText("The Harp");

			const searchInput = screen.getByPlaceholderText(
				/search by name, city/i,
			);
			fireEvent.change(searchInput, { target: { value: "Lower Mall" } });

			await waitFor(() => {
				expect(screen.getByText("Blue Anchor")).toBeInTheDocument();
				expect(screen.queryByText("The Harp")).not.toBeInTheDocument();
				expect(screen.queryByText("The Crown")).not.toBeInTheDocument();
			});
		});

		it("strips leading and trailing spaces from the search term", async () => {
			const fetchSpy = vi
				.spyOn(globalThis, "fetch")
				.mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			const searchInput = screen.getByPlaceholderText(
				/search by name, city/i,
			);
			fireEvent.change(searchInput, { target: { value: "  harp  " } });

			await waitFor(() => {
				const searches = fetchSpy.mock.calls.map(
					([url]) =>
						new URL(url as string, "http://localhost").searchParams.get(
							"search",
						),
				);
				expect(searches).toContain("harp");
				expect(searches).not.toContain("  harp  ");
			});
		});

		it("does not show match count when search term is empty", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(screen.queryByText(/Showing/i)).not.toBeInTheDocument();
		});

		it("populates the search input from a ?search= URL param, not just ?q=", async () => {
			mockSearchParams.set("search", "crown");
			vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
				const search = new URL(url as string, "http://localhost").searchParams.get("search") ?? "";
				const filtered = SAMPLE_PUBS.filter((p) =>
					p.name.toLowerCase().includes(search.toLowerCase()),
				);
				return Promise.resolve(jsonResponse({ data: filtered }));
			});

			render(<Pubs />);

			await screen.findByText("The Crown");

			const searchInput = screen.getByPlaceholderText(/search by name, city/i);
			expect(searchInput).toHaveValue("crown");
			expect(screen.queryByText("The Harp")).not.toBeInTheDocument();
			expect(screen.queryByText("Blue Anchor")).not.toBeInTheDocument();
		});
	});

	describe("amenities/type URL param validation", () => {
		it("ignores an unknown ?type= value instead of sending it to the API", async () => {
			mockSearchParams.set("type", "SPACESHIP");
			const fetchMock = vi
				.spyOn(globalThis, "fetch")
				.mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(screen.getByLabelText("Filter by type")).toHaveValue("");
			const pubsCall = fetchMock.mock.calls.find((call) =>
				(call[0] as string).includes("/api/pubs?"),
			);
			expect(pubsCall).toBeDefined();
			const url = new URL(pubsCall?.[0] as string, "http://localhost");
			expect(url.searchParams.get("type")).toBeNull();
		});

		it("keeps a known ?type= value", async () => {
			mockSearchParams.set("type", "BAR");
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(screen.getByLabelText("Filter by type")).toHaveValue("BAR");
		});

		it("drops an unknown key from ?amenities= instead of sending it to the API", async () => {
			mockSearchParams.set("amenities", "hasJukebox,hasFood");
			const fetchMock = vi
				.spyOn(globalThis, "fetch")
				.mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(
				screen.getByRole("button", { name: "Food available" }),
			).toHaveAttribute("aria-pressed", "true");
			const pubsCall = fetchMock.mock.calls.find((call) =>
				(call[0] as string).includes("/api/pubs?"),
			);
			expect(pubsCall).toBeDefined();
			const url = new URL(pubsCall?.[0] as string, "http://localhost");
			expect(url.searchParams.has("amenities[hasJukebox]")).toBe(false);
			expect(url.searchParams.get("amenities[hasFood]")).toBe("true");
		});
	});

	describe("edit status filter", () => {
		it("hides the Show filter when the user is logged out", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(screen.queryByText("Show:")).not.toBeInTheDocument();
		});

		it("shows the Show filter when logged in, and sends editedByMe to the API", async () => {
			const fetchMock = mockAuthedFetch(() =>
				jsonResponse({ data: SAMPLE_PUBS }),
			);

			render(<Pubs />);

			const editedBtn = await screen.findByRole("button", { name: "Edited" });
			fireEvent.click(editedBtn);

			await waitFor(() => {
				const pubsCalls = fetchMock.mock.calls.filter((call) =>
					(call[0] as string).includes("/api/pubs"),
				);
				const lastCall = pubsCalls[pubsCalls.length - 1];
				const url = new URL(lastCall[0] as string, "http://localhost");
				expect(url.searchParams.get("editedByMe")).toBe("true");
			});
		});

		it("does not attach an explicit Authorization header on the pubs request, relying on the httpOnly auth cookie", async () => {
			const fetchMock = mockAuthedFetch(() => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			const pubsCall = fetchMock.mock.calls.find((call) =>
				(call[0] as string).includes("/api/pubs"),
			);
			expect(
				new Headers(pubsCall?.[1]?.headers).get("Authorization"),
			).toBeNull();
		});

		it("shows an error when editedByMe is requested while unauthorized", async () => {
			mockAuthedFetch(() => jsonResponse({ error: "Unauthorized" }, 401));

			render(<Pubs />);

			const editedBtn = await screen.findByRole("button", { name: "Edited" });
			fireEvent.click(editedBtn);

			expect(await screen.findByText(/Error loading pubs/)).toBeInTheDocument();
		});
	});

	describe("pagination", () => {
		const FULL_PAGE_PUBS = Array.from({ length: 50 }, (_, i) => ({
			id: String(i + 1),
			name: `Pub ${i + 1}`,
			city: "London",
			address: `${i + 1} Test Street`,
			country: "GB",
		}));

		it("disables Next once pagination.hasNext is false, even on a full page of results", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
				jsonResponse({
					data: FULL_PAGE_PUBS,
					pagination: { page: 1, limit: 50, total: 50, pages: 1, hasNext: false, hasPrev: false },
				}),
			);

			render(<Pubs />);

			const nextBtn = await screen.findByRole("button", { name: /Next/ });
			expect(nextBtn).toBeDisabled();
		});

		it("enables Next when pagination.hasNext is true", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
				jsonResponse({
					data: FULL_PAGE_PUBS,
					pagination: { page: 1, limit: 50, total: 120, pages: 3, hasNext: true, hasPrev: false },
				}),
			);

			render(<Pubs />);

			const nextBtn = await screen.findByRole("button", { name: /Next/ });
			expect(nextBtn).not.toBeDisabled();
		});

		it("falls back to the page-size heuristic when the response has no pagination field", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
				jsonResponse({ data: FULL_PAGE_PUBS }),
			);

			render(<Pubs />);

			const nextBtn = await screen.findByRole("button", { name: /Next/ });
			expect(nextBtn).not.toBeDisabled();
		});

		it("shows the result count against the real total from pagination", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
				jsonResponse({
					data: SAMPLE_PUBS,
					pagination: { page: 1, limit: 50, total: 2846, pages: 57, hasNext: true, hasPrev: false },
				}),
			);

			render(<Pubs />);

			expect(await screen.findByText("3 / 2846 pubs")).toBeInTheDocument();
		});
	});

	describe("Needs attention sort", () => {
		const LOW_SCORE_PUB = {
			id: "1",
			name: "The Harp",
			city: "London",
			address: "47 Chandos Place",
			country: "GB",
		};
		const HIGH_SCORE_PUB = {
			id: "2",
			name: "The Crown",
			city: "Manchester",
			address: "5 Crown Street",
			country: "GB",
			description: "A lovely pub",
			imageUrl: "http://example.com/img.jpg",
			openingHours: { mon: { open: "09:00", close: "23:00" } },
			beerTypes: ["Lager"],
			website: "http://example.com",
			phone: "0123456789",
			beerGardens: [{ name: "Garden" }],
			isIndependent: true,
			hasFood: true,
			hasSundayRoast: true,
			hasBeerGarden: true,
			hasCaskAle: true,
			isBeerFocused: true,
			isDogFriendly: true,
			isFamilyFriendly: true,
			hasStepFreeAccess: true,
			hasAccessibleToilet: true,
			hasLiveSport: true,
			hasLiveMusic: true,
			hasPoolTable: true,
			hasDartsBoard: true,
			hasAirConditioning: true,
		};

		it("sorts pubs by completeness score ascending and shows a completeness pill", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: [HIGH_SCORE_PUB, LOW_SCORE_PUB] }));

			render(<Pubs />);

			await screen.findByText("The Harp");

			fireEvent.change(screen.getByLabelText("Sort pubs"), {
				target: { value: "needs-attention" },
			});

			const rows = await screen.findAllByRole("row");
			expect(rows[1]).toHaveTextContent("The Harp");
			expect(rows[2]).toHaveTextContent("The Crown");
			expect(screen.getAllByText(/% complete/)).toHaveLength(2);
		});
	});

	describe("Near me", () => {
		it("requests the user's location when clicked", async () => {
			const getCurrentPosition = vi.fn();
			vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");
			fireEvent.click(screen.getByRole("button", { name: /near me/i }));

			expect(getCurrentPosition).toHaveBeenCalledTimes(1);

			vi.unstubAllGlobals();
		});

		it("shows a message when the browser has no geolocation support", async () => {
			vi.stubGlobal("navigator", {});
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");
			fireEvent.click(screen.getByRole("button", { name: /near me/i }));

			expect(
				await screen.findByText(/isn't supported in this browser/i),
			).toBeInTheDocument();

			vi.unstubAllGlobals();
		});

		it("shows a message when location permission is denied", async () => {
			vi.stubGlobal("navigator", {
				geolocation: {
					getCurrentPosition: (
						_success: PositionCallback,
						error?: PositionErrorCallback,
					) => error?.({} as GeolocationPositionError),
				},
			});
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");
			fireEvent.click(screen.getByRole("button", { name: /near me/i }));

			expect(
				await screen.findByText(/location permission denied/i),
			).toBeInTheDocument();

			vi.unstubAllGlobals();
		});

		it("sends lat/lng to the API once permission is granted, and shows distance", async () => {
			vi.stubGlobal("navigator", {
				geolocation: {
					getCurrentPosition: (success: PositionCallback) =>
						success({
							coords: { latitude: 51.5, longitude: -0.1 },
						} as GeolocationPosition),
				},
			});
			const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
				const url = new URL(input as string, "http://localhost");
				const withDistance = url.searchParams.has("lat")
					? SAMPLE_PUBS.map((p) => ({ ...p, distance: 1.2 }))
					: SAMPLE_PUBS;
				return Promise.resolve(jsonResponse({ data: withDistance }));
			});

			render(<Pubs />);

			await screen.findByText("The Harp");
			fireEvent.click(screen.getByRole("button", { name: /near me/i }));

			await waitFor(() => {
				const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
				const url = new URL(lastCall[0] as string, "http://localhost");
				expect(url.searchParams.get("lat")).toBe("51.5");
				expect(url.searchParams.get("lng")).toBe("-0.1");
			});

			expect(await screen.findAllByText("1.2 km")).toHaveLength(SAMPLE_PUBS.length);

			vi.unstubAllGlobals();
		});

		it("clears lat/lng when Near me is toggled off", async () => {
			vi.stubGlobal("navigator", {
				geolocation: {
					getCurrentPosition: (success: PositionCallback) =>
						success({
							coords: { latitude: 51.5, longitude: -0.1 },
						} as GeolocationPosition),
				},
			});
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);

			await screen.findByText("The Harp");
			const nearMeBtn = screen.getByRole("button", { name: /near me/i });
			fireEvent.click(nearMeBtn);

			await waitFor(() => {
				expect(nearMeBtn).toHaveAttribute("aria-pressed", "true");
			});

			fireEvent.click(screen.getByRole("button", { name: /near me/i }));

			// Toggling off returns to the exact filters/page seen before "Near me"
			// was enabled, so this may be served from the response cache rather
			// than issuing a new fetch - assert on the resulting UI state instead.
			await waitFor(() => {
				expect(
					screen.getByRole("button", { name: /near me/i }),
				).toHaveAttribute("aria-pressed", "false");
			});

			vi.unstubAllGlobals();
		});

		it("restores an active Near me filter from the URL, without re-requesting location", async () => {
			mockSearchParams.set("lat", "51.5");
			mockSearchParams.set("lng", "-0.1");
			const getCurrentPosition = vi.fn();
			vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
			const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
				jsonResponse({ data: SAMPLE_PUBS.map((p) => ({ ...p, distance: 1.2 })) }),
			);

			render(<Pubs />);

			await screen.findByText("The Harp");

			expect(getCurrentPosition).not.toHaveBeenCalled();
			expect(
				screen.getByRole("button", { name: /near me/i }),
			).toHaveAttribute("aria-pressed", "true");

			const pubsCalls = fetchMock.mock.calls.filter((call) =>
				(call[0] as string).includes("/api/pubs"),
			);
			const url = new URL(pubsCalls[pubsCalls.length - 1][0] as string, "http://localhost");
			expect(url.searchParams.get("lat")).toBe("51.5");
			expect(url.searchParams.get("lng")).toBe("-0.1");

			vi.unstubAllGlobals();
		});
	});

	describe("recent searches", () => {
		function getSearchInput(): HTMLElement {
			return screen.getByPlaceholderText(/search by name, city/i);
		}

		it("shows stored recent searches when the empty search box is focused", async () => {
			localStorage.setItem("recentSearches", JSON.stringify(["Kensington", "CR0"]));
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);
			await screen.findByText("The Harp");

			expect(screen.queryByText("Recent searches")).not.toBeInTheDocument();
			fireEvent.focus(getSearchInput());

			expect(screen.getByText("Recent searches")).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "Kensington" })).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "CR0" })).toBeInTheDocument();
		});

		it("runs a recent search when it is clicked", async () => {
			localStorage.setItem("recentSearches", JSON.stringify(["Kensington"]));
			const fetchSpy = vi
				.spyOn(globalThis, "fetch")
				.mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);
			await screen.findByText("The Harp");

			fireEvent.focus(getSearchInput());
			fireEvent.click(screen.getByRole("button", { name: "Kensington" }));

			expect(getSearchInput()).toHaveValue("Kensington");
			await waitFor(() => {
				const urls = fetchSpy.mock.calls.map(([u]) => String(u));
				expect(urls.some((u) => u.includes("search=Kensington"))).toBe(true);
			});
			expect(screen.queryByText("Recent searches")).not.toBeInTheDocument();
		});

		it("saves the search term when Enter is pressed", async () => {
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);
			await screen.findByText("The Harp");

			const input = getSearchInput();
			fireEvent.change(input, { target: { value: "CR0" } });
			fireEvent.keyDown(input, { key: "Enter" });

			expect(JSON.parse(localStorage.getItem("recentSearches") ?? "[]")).toEqual(["CR0"]);
		});

		it("removes a single recent search and clears them all", async () => {
			localStorage.setItem("recentSearches", JSON.stringify(["Kensington", "CR0"]));
			vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({ data: SAMPLE_PUBS }));

			render(<Pubs />);
			await screen.findByText("The Harp");
			fireEvent.focus(getSearchInput());

			fireEvent.click(screen.getByRole("button", { name: "Remove CR0 from recent searches" }));
			expect(screen.queryByRole("button", { name: "CR0" })).not.toBeInTheDocument();
			expect(JSON.parse(localStorage.getItem("recentSearches") ?? "[]")).toEqual(["Kensington"]);

			fireEvent.click(screen.getByRole("button", { name: "Clear" }));
			expect(screen.queryByText("Recent searches")).not.toBeInTheDocument();
			expect(localStorage.getItem("recentSearches")).toBe("[]");
		});
	});

	describe("saved searches", () => {
		it("applies a saved search's filters when it is run", async () => {
			const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
				const url = String(input);
				if (url.includes("/api/auth/me/saved-searches")) {
					return jsonResponse({
						savedSearches: [
							{
								id: "s1",
								name: "Croydon gardens",
								params: { search: "CR0", type: "PUB", amenities: { hasBeerGarden: true } },
								createdAt: "2026-10-01T00:00:00.000Z",
								updatedAt: "2026-10-01T00:00:00.000Z",
							},
						],
					});
				}
				if (url.includes("/api/auth/me")) return jsonResponse(AUTHED_USER);
				return jsonResponse({ data: SAMPLE_PUBS });
			});

			render(<Pubs />);
			fireEvent.click(await screen.findByRole("button", { name: "Saved searches (1)" }));
			fireEvent.click(screen.getByRole("link", { name: "Croydon gardens" }));

			expect(screen.getByPlaceholderText(/search by name, city/i)).toHaveValue("CR0");
			await waitFor(() => {
				const urls = fetchSpy.mock.calls.map(([u]) => decodeURIComponent(String(u)));
				expect(
					urls.some(
						(u) =>
							u.startsWith("/api/pubs?") &&
							u.includes("search=CR0") &&
							u.includes("amenities[hasBeerGarden]=true") &&
							u.includes("type=PUB"),
					),
				).toBe(true);
			});
		});
	});
});
