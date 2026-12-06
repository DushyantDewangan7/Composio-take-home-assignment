import { describe, expect, it } from "vitest";
import { getLibraryGuide } from "../data/guides";
import { lintUseCase } from "../lib/lint";
import { blocked, makeGuide } from "./helpers";

const restricted = [{ name: "https://www.googleapis.com/auth/gmail.readonly", tier: "restricted", purpose: "Read mail" }];
const create = { id: "create", title: "Create the app", actor: "you" as const, gate: "none" as const, detail: "d" };
const isRestrictedWarning = (w: string) => /restricted scope/.test(w);

describe("restricted-scope lint", () => {
  it("stays quiet on Gmail's team paths, where Google does not review the app", () => {
    const gmail = getLibraryGuide("gmail")!;
    for (const id of ["internal", "testing"]) {
      const uc = gmail.useCases.find((u) => u.id === id)!;
      expect(lintUseCase(gmail, uc).filter(isRestrictedWarning), id).toEqual([]);
    }
  });
  it("warns on a customer path with a restricted scope and no assessment step", () => {
    const g = makeGuide([create], { whoConnects: "customers", scopes: restricted });
    expect(lintUseCase(g, g.useCases[0]).some(isRestrictedWarning)).toBe(true);
  });
  it("leaves it to the step when the path already has a security assessment", () => {
    const casa = { id: "casa", title: "Security assessment", actor: "you" as const, gate: "security-assessment" as const, detail: "d", ifBlocked: blocked, claimIds: ["c-a"] };
    const g = makeGuide([create, casa], { whoConnects: "customers", scopes: restricted });
    expect(lintUseCase(g, g.useCases[0]).some(isRestrictedWarning)).toBe(false);
  });
  it("stays quiet on a team path", () => {
    const g = makeGuide([create], { whoConnects: "team", scopes: restricted });
    expect(lintUseCase(g, g.useCases[0]).some(isRestrictedWarning)).toBe(false);
  });
});
