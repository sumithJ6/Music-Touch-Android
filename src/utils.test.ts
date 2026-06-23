import { describe, it, expect } from "vitest";
import { getArtistName } from "./utils";

describe("getArtistName", () => {
  it('should return "Unknown Artist" for falsy inputs', () => {
    expect(getArtistName(null)).toBe("Unknown Artist");
    expect(getArtistName(undefined)).toBe("Unknown Artist");
    expect(getArtistName("")).toBe("Unknown Artist");
    expect(getArtistName(0)).toBe("Unknown Artist");
    expect(getArtistName(false)).toBe("Unknown Artist");
  });

  it("should return the string if the input is a string", () => {
    expect(getArtistName("Daft Punk")).toBe("Daft Punk");
    expect(getArtistName("Artist")).toBe("Artist");
  });

  it('should return "Unknown Artist" for empty arrays', () => {
    expect(getArtistName([])).toBe("Unknown Artist");
  });

  it("should return joined string for array of strings", () => {
    expect(getArtistName(["Daft Punk", "Pharrell Williams"])).toBe(
      "Daft Punk,Pharrell Williams",
    );
    expect(getArtistName(["Single Artist"])).toBe("Single Artist");
  });

  it("should extract names and join for array of objects", () => {
    expect(
      getArtistName([{ name: "Daft Punk" }, { name: "Pharrell Williams" }]),
    ).toBe("Daft Punk,Pharrell Williams");
    expect(getArtistName([{ name: "Single Artist" }])).toBe("Single Artist");
  });

  it("should handle mixed arrays and ignore invalid entries", () => {
    const input = [
      "Daft Punk",
      null,
      undefined,
      { name: "Pharrell Williams" },
      { title: "Not a name" },
      "",
      123, // Note: The code doesn't explicitly handle numbers in array gracefully, it will return ""
    ];
    expect(getArtistName(input)).toBe("Daft Punk,Pharrell Williams");
  });

  it('should return "Unknown Artist" if array only contains invalid entries', () => {
    expect(getArtistName([null, undefined, { title: "No Name" }, ""])).toBe(
      "Unknown Artist",
    );
  });

  it("should return the name property if input is an object", () => {
    expect(getArtistName({ name: "Daft Punk" })).toBe("Daft Punk");
  });

  it('should return "Unknown Artist" for objects without a name property', () => {
    expect(getArtistName({ title: "Song Title" })).toBe("Unknown Artist");
    expect(getArtistName({})).toBe("Unknown Artist");
  });

  it('should return "Unknown Artist" for other unknown types like functions or symbols', () => {
    expect(getArtistName(() => {})).toBe("Unknown Artist");
    expect(getArtistName(Symbol("test"))).toBe("Unknown Artist");
  });
});
