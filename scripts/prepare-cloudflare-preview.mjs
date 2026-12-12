import { writeFile } from "node:fs/promises";

// Applied by Workers Static Assets without invoking the Worker.
await writeFile(new URL("../dist/client/_headers", import.meta.url), "/*\n  X-Robots-Tag: noindex, nofollow\n");
