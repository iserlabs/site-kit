// `node --import @iserlabs/site-kit/register build.mjs` lets a tool's build script import the kit's
// TypeScript source straight from node_modules (types stripped by hooks.mjs, Node 24).
import { register } from "node:module";

register("./hooks.mjs", import.meta.url);
