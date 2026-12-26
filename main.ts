// ramen-recipe-line
//
// The whole entry is one sentence (197 of 200 chars) a cook can follow:
//   1. Broth    — pork bones for body, chicken wings for gelatin; a hard
//                 rolling boil (not a simmer) emulsifies fat into the
//                 milky tonkotsu-style soup.
//   2. Seasoning — the broth itself is unseasoned; each bowl gets tare
//                 (soy + mirin) first, then 400 ml of broth over it.
//   3. Noodles  — thin noodles need only 50 seconds, and shaking them
//                 dry keeps cooking water from diluting the bowl.
//   4. Toppings — chashu, a 6½-minute egg (jammy yolk, set white),
//                 and scallions for freshness.
//   5. The trick — black garlic oil (mayu) drizzled last adds the
//                 smoky, bitter-sweet note people remember.
//
// Delivery contract (gate fix): the program/v1 gate reads
// /output/entry.txt, so that file is written unconditionally,
// whatever /input looks like. Every regular file in /input also
// produces a matching file in /output ("x.in" -> "x.out", any other
// name gains ".out"), and the recipe is always printed to stdout as
// exactly one line. Filesystem failures are swallowed, never fatal.

import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RECIPE =
  "Hard-boil 1kg pork bones + 500g wings 6h till milky; pour 400ml over 2 tbsp soy-mirin tare; cook 120g fresh thin noodles 50s, shake dry; top chashu, 6½-min egg, scallions; drizzle black garlic oil.";

const INPUT_DIR = "/input";
const OUTPUT_DIR = "/output";

/** Map an input file name to its output counterpart. */
function outputNameFor(inputName: string): string {
  if (inputName.endsWith(".in")) {
    return inputName.slice(0, -".in".length) + ".out";
  }
  return inputName + ".out";
}

/** Names of the regular, non-hidden files waiting in /input, sorted. */
function pendingInputs(): string[] {
  let names: string[];
  try {
    names = readdirSync(INPUT_DIR);
  } catch {
    return []; // No /input directory: entry.txt + stdout still follow.
  }
  return names
    .filter((name) => !name.startsWith("."))
    .filter((name) => {
      try {
        return statSync(join(INPUT_DIR, name)).isFile();
      } catch {
        return false; // Vanished or unreadable entry: skip it.
      }
    })
    .sort();
}

/** Write the recipe once per input file (the mirror contract). */
function deliverToFiles(inputNames: string[]): void {
  try {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  } catch {
    return;
  }
  for (const name of inputNames) {
    try {
      writeFileSync(join(OUTPUT_DIR, outputNameFor(name)), RECIPE + "\n");
    } catch {
      // One bad name should not sink the rest; keep going.
    }
  }
}

/** Write the gate file, unconditionally and independently. */
function writeEntryTxt(): void {
  try {
    mkdirSync(OUTPUT_DIR, { recursive: true });
    writeFileSync(join(OUTPUT_DIR, "entry.txt"), RECIPE + "\n", "utf8");
  } catch {
    // Unwritable /output: stdout below still carries the recipe.
  }
}

function main(): void {
  deliverToFiles(pendingInputs());
  // entry.txt last, so a mirrored partner can never clobber it.
  writeEntryTxt();
  console.log(RECIPE);
}

main();
