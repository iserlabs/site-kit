// `node --import @iserlabs/site-kit/register build.mjs` lets a tool's build script import the kit's
// TypeScript source straight from node_modules. The CLI imports this too, so there is one way to switch the loader on.
import { register } from "node:module";

register("./hooks.mjs", import.meta.url);
