import { beforeEach, describe, expect, it } from "vitest";
import {
  captureInitialUtms,
  getStoredUtms,
  parseUtmParams,
} from "../analytics.ts";

describe("analytics UTM capture", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("parses supported UTM and ref parameters and ignores blank or unknown ones", () => {
    const parsed = parseUtmParams(
      "?utm_source=facebook&utm_medium=group&utm_campaign=christmas-puppy&ref=trainer-dublin&utm_term=   &foo=bar",
    );

    expect(parsed).toEqual({
      utm_source: "facebook",
      utm_medium: "group",
      utm_campaign: "christmas-puppy",
      ref: "trainer-dublin",
    });
  });

  it("persists UTMs in sessionStorage and preserves earlier values when later URLs have none", () => {
    window.history.replaceState(
      {},
      "",
      "/?utm_source=tiktok&utm_campaign=who-fed-the-dog",
    );
    expect(captureInitialUtms()).toEqual({
      utm_source: "tiktok",
      utm_campaign: "who-fed-the-dog",
    });

    window.history.replaceState({}, "", "/");
    expect(captureInitialUtms()).toEqual({
      utm_source: "tiktok",
      utm_campaign: "who-fed-the-dog",
    });
    expect(getStoredUtms()).toEqual({
      utm_source: "tiktok",
      utm_campaign: "who-fed-the-dog",
    });
  });
});
