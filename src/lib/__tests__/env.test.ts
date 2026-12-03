import { describe, expect, it } from "vitest";
import { parseEnv } from "../env";

describe("parseEnv", () => {
  it("parses valid minimal MySQL environment configuration", () => {
    const env = parseEnv({
      NODE_ENV: "development",
      DATABASE_URL: "mysql://openthought:secret@localhost:3306/openthought",
    });

    expect(env.NEXT_PUBLIC_APP_NAME).toBe("OpenThought");
    expect(env.NEXT_PUBLIC_APP_DOMAIN).toBe("openthought.com");
    expect(env.DEFAULT_LOCALE).toBe("en");
    expect(env.AI_PROVIDER).toBe("none");
  });

  it("rejects non-MySQL DATABASE_URL", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      })
    ).toThrow(/DATABASE_URL must be a MySQL connection string/);
  });

  it("rejects missing DATABASE_URL", () => {
    expect(() => parseEnv({})).toThrow(/Invalid environment configuration/);
  });
});
