// Your tool's data step: read the source, write data/snapshot.json as { takenAt, rows: [ {..}, .. ] }.
// It must fail loudly when the source cannot be read, so the page never shows old numbers as new.
import { writeFileSync } from "node:fs";

const rows = []; // fill from the tool's source
writeFileSync("data/snapshot.json", `${JSON.stringify({ takenAt: new Date().toISOString(), rows }, null, 2)}\n`);
console.log(`snapshot ${rows.length} rows`);
