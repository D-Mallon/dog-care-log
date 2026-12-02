import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateImageFile } from "../imageValidation.ts";

function fakeFile(type: string, size: number): File {
  const file = new File(["x"], "test.bin", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateImageFile", () => {
  it("accepts images within the size limit", () => {
    expect(validateImageFile(fakeFile("image/jpeg", 1024))).toBeNull();
    expect(
      validateImageFile(fakeFile("image/png", MAX_IMAGE_BYTES)),
    ).toBeNull();
  });

  it("rejects non-image files", () => {
    expect(validateImageFile(fakeFile("application/pdf", 1024))).toMatch(
      /choose an image/i,
    );
  });

  it("rejects files over the 5 MB limit", () => {
    expect(
      validateImageFile(fakeFile("image/jpeg", MAX_IMAGE_BYTES + 1)),
    ).toMatch(/smaller than 5 mb/i);
  });
});
