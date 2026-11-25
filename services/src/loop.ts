import { log } from "./config";

export const runOnce = process.argv.includes("--once");

export async function repeatEvery(name: string, seconds: number, task: () => Promise<void>) {
  for (;;) {
    try {
      await task();
    } catch (e) {
      log(name, "error:", (e as Error).message.split("\n")[0]);
      if (runOnce) process.exit(1);
    }
    if (runOnce) return;
    await Bun.sleep(seconds * 1000);
  }
}
