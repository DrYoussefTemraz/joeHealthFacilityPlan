import { describe, expect, it } from "vitest";

import { serviceChargeCode } from "@/lib/service-codes";

describe("serviceChargeCode", () => {
  it("derives a stable charge code from the service code", () => {
    expect(serviceChargeCode("EMERG-0001")).toBe("CHG-EMERG-0001");
    expect(serviceChargeCode("")).toBe("CHG-");
  });
});
