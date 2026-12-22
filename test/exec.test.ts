import { describe, expect, it } from "vitest";

import { exec } from "../src/exec";

const node = process.execPath;

describe("exec", () => {
  // `npm` is a `.cmd` shim on Windows, which `child_process.spawn` can't resolve on its own.
  it("resolves a command through PATH, including .cmd shims on Windows", async () => {
    await expect(exec("npm", ["--version"])).resolves.toMatch(/^\d+\.\d+\.\d+/);
  }, 15_000);

  it("parses a command string into a file and arguments", async () => {
    await expect(exec("node --version")).resolves.toMatch(/^v\d+\.\d+\.\d+/);
  });

  it("passes arguments through without shell interpretation", async () => {
    const args = ["a b", "$HOME", "%PATH%", "&& echo no", '"quoted"'];
    const output = await exec(node, ["-e", "console.log(JSON.stringify(process.argv.slice(1)))", ...args]);
    expect(JSON.parse(output)).toEqual(args);
  });

  it("writes input to stdin", async () => {
    await expect(exec(node, ["-e", "process.stdin.pipe(process.stdout)"], { input: "hello" })).resolves.toBe("hello");
  });

  it("closes stdin when no input is supplied", async () => {
    const script = "process.stdin.resume(); process.stdin.on('end', () => process.stdout.write('closed'))";
    await expect(exec(node, ["-e", script], { timeout: 2_000 })).resolves.toBe("closed");
  });

  it("returns a Buffer when encoding is 'buffer'", async () => {
    const output = await exec(node, ["--version"], { encoding: "buffer" });
    expect(Buffer.isBuffer(output)).toBe(true);
  });

  it("returns the result of parseOutput", async () => {
    await expect(exec(node, ["-p", "1 + 1"], { parseOutput: ({ stdout }) => Number(stdout) })).resolves.toBe(2);
  });

  it("rejects on a non-zero exit code", async () => {
    await expect(exec(node, ["-e", "process.exit(3)"])).rejects.toMatchObject({ exitCode: 3 });
  });

  it("rejects when the command doesn't exist", async () => {
    await expect(exec("raycast-utils-missing-command", [])).rejects.toThrow("ENOENT");
  });

  it("rejects when the command times out", async () => {
    await expect(exec(node, ["-e", "setTimeout(() => {}, 5000)"], { timeout: 100 })).rejects.toThrow("timed out");
  });

  it("rejects when the signal aborts", async () => {
    const controller = new AbortController();
    const promise = exec(node, ["-e", "setTimeout(() => {}, 5000)"], { signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toThrow();
  });
});
