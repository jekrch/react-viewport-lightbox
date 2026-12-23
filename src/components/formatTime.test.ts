import { expect, it } from "vitest";
import { formatTime } from "./formatTime";

it("formats seconds as a clock, with hours only when there are some", () => {
  expect(formatTime(0)).toBe("0:00");
  expect(formatTime(9.9)).toBe("0:09");
  expect(formatTime(75)).toBe("1:15");
  expect(formatTime(3723)).toBe("1:02:03");
  expect(formatTime(NaN)).toBe("0:00");
  expect(formatTime(Infinity)).toBe("0:00");
});
