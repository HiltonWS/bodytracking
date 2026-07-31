import { describe, expect, it } from "vitest";
import { angle, average, distance } from "./geometry";

describe("geometry", () => {
  it("computes distance between two points", () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it("computes angle in degrees", () => {
    const value = angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 });
    expect(Math.round(value)).toBe(90);
  });

  it("returns average for a numeric list", () => {
    expect(average([60, 80, 100])).toBe(80);
  });
});
