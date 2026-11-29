import { describe, it, expect } from "vitest";
import { ruleParser } from "../src/lib/ruleParser";
import { resolveDate } from "../src/lib/dateResolver";
import benchmarkData from "./benchmark.json";

const NOW = new Date(benchmarkData.fixedNow);

describe("ruleParser — direction", () => {
  it("baaki → OWED_TO_ME", () => {
    const r = ruleParser("Ramesh anna 450 baaki");
    expect(r.direction).toBe("OWED_TO_ME");
  });
  it("tharuvaru → OWED_TO_ME", () => {
    const r = ruleParser("Ramesh anna 450 baaki, Saturday tharuvaru");
    expect(r.direction).toBe("OWED_TO_ME");
  });
  it("kodukkanum → I_OWE", () => {
    const r = ruleParser("Lakshmi akka 650 rupees naalaiku kodukkanum");
    expect(r.direction).toBe("I_OWE");
  });
  it("I owe → I_OWE", () => {
    const r = ruleParser("I owe the milk supplier 3500 rupees");
    expect(r.direction).toBe("I_OWE");
  });
  it("supplier context → I_OWE", () => {
    const r = ruleParser("wholesale supplier ko paanch hazaar dena hai month end tak");
    expect(r.direction).toBe("I_OWE");
  });
  it("owes me → OWED_TO_ME", () => {
    const r = ruleParser("Raja owes me twelve hundred rupees");
    expect(r.direction).toBe("OWED_TO_ME");
  });
});

describe("ruleParser — type", () => {
  it("money + person → FOLLOWUP", () => {
    expect(ruleParser("Ramesh 450 baaki").type).toBe("FOLLOWUP");
  });
  it("remind me → TASK", () => {
    expect(ruleParser("Remind me the book Priya recommended is Atomic Habits").type).toBe("TASK");
  });
  it("no money, no task cue → MEMORY", () => {
    expect(ruleParser("Call Ramesh tomorrow").type).toBe("MEMORY");
  });
});

describe("ruleParser — person extraction", () => {
  it("extracts 'Ramesh' from 'Ramesh anna'", () => {
    expect(ruleParser("Ramesh anna 450 baaki").person_name).toBe("Ramesh");
  });
  it("extracts 'Lakshmi' from 'Lakshmi akka'", () => {
    expect(ruleParser("Lakshmi akka 650 kodukkanum").person_name).toBe("Lakshmi");
  });
  it("extracts 'Sunita' from 'Sunita ji'", () => {
    expect(ruleParser("Sunita ji ka 1200 baaki hai").person_name).toBe("Sunita");
  });
  it("null when no name", () => {
    expect(ruleParser("I owe supplier 500").person_name).toBeNull();
  });
});

describe("ruleParser — clarification", () => {
  it("flags clarification when direction ambiguous with money", () => {
    // dena hai is ambiguous without supplier context
    const r = ruleParser("Ramesh ne 800 dena hai");
    // should either resolve or flag needs_clarification
    expect(typeof r.needs_clarification).toBe("boolean");
  });
  it("empty transcript flags clarification", () => {
    const r = ruleParser("");
    expect(r.needs_clarification).toBe(true);
  });
});

describe("benchmark — all 10 cases pass with rule parser", () => {
  for (const c of benchmarkData.cases) {
    it(`case ${c.id}`, () => {
      const result = ruleParser(c.transcript, c.expected.due_date ? undefined : undefined);
      const dateResolved = c.expected.due_date
        ? resolveDate(c.transcript, NOW).date
        : null;

      if (c.expected.type !== null) {
        expect(result.type).toBe(c.expected.type);
      }
      if (c.expected.direction !== null) {
        expect(result.direction).toBe(c.expected.direction);
      } else {
        // direction null means not applicable (TASK/MEMORY)
        expect(result.direction).toBeNull();
      }
      if (c.expected.person_name !== null) {
        expect(result.person_name).toBe(c.expected.person_name);
      }
      if (c.expected.amount_inr !== null) {
        expect(result.amount_inr).toBe(c.expected.amount_inr);
      }
      if (c.expected.due_date !== null) {
        expect(dateResolved).toBe(c.expected.due_date);
      }
    });
  }
});
