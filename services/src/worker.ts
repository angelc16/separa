import { runFeeder } from "./feeder";
import { runKeeper } from "./keeper";

await Promise.all([runFeeder(), runKeeper()]);
