// One-Line Recipe for the Perfect Bowl of Ramen
// Node 22+, no dependencies, no build step: `node main.ts`.
//
// Behaviour:
//   1. Mirror everything under /input into /output, renaming a trailing
//      ".in" to ".out" and keeping every other name unchanged.
//   2. Unconditionally write the recipe to /output/entry.txt, whatever
//      /input looks like (missing, empty, a plain file, unreadable).
//   3. Print exactly one line to stdout: the same recipe.
// Each filesystem step fails independently and silently, so one bad
// path can never stop entry.txt from being attempted or the recipe
// from reaching stdout. entry.txt is written last, after mirroring,
// so a mirrored file can never clobber it.

// Five beats in one 197-character line: milky bone broth, soy-mirin
// tare under the hot soup, briefly cooked thin noodles shaken dry,
// chashu with a 6½-minute egg and scallions, black garlic oil last.
const RECIPE =
  "Hard-boil 1kg pork bones + 500g wings 6h till milky; pour 400ml over 2 tbsp soy-mirin tare; cook 120g fresh thin noodles 50s, shake dry; top chashu, 6½-min egg, scallions; drizzle black garlic oil.";

const INPUT_DIR = "/input";
const OUTPUT_DIR = "/output";

// An async wrapper with dynamic imports, so the file runs the same
// whether the harness loads .ts as ESM or as CommonJS.
(async () => {
  let shown = false;
  const show = (): void => {
    if (shown) return;
    shown = true;
    try {
      console.log(RECIPE);
    } catch {
      // Even a broken stdout must not become a crash.
    }
  };

  try {
    const fs: any = await import("node:fs");
    const path: any = await import("node:path");

    // Run one step, swallowing any failure so later steps still run.
    const safely = (step: () => void): void => {
      try {
        step();
      } catch {
        // Intentionally ignored: see the contract above.
      }
    };

    // "case.in" -> "case.out"; any other name is mirrored as-is.
    const outName = (name: string): string => name.replace(/\.in$/i, ".out");

    // Recursively mirror src into OUTPUT_DIR/rel. Real paths of visited
    // directories are remembered, so a symlink cycle cannot loop.
    const seen = new Set<string>();
    const mirror = (src: string, rel: string): void => {
      safely(() => {
        const real = fs.realpathSync(src);
        if (seen.has(real)) return;
        seen.add(real);

        const destDir = rel ? path.join(OUTPUT_DIR, rel) : OUTPUT_DIR;
        safely(() => fs.mkdirSync(destDir, { recursive: true }));

        let items: any[] = [];
        safely(() => {
          items = fs.readdirSync(src, { withFileTypes: true });
        });

        for (const item of items) {
          const from = path.join(src, item.name);
          const relPath = rel ? path.join(rel, item.name) : item.name;
          safely(() => {
            // statSync follows symlinks: a linked file or directory is
            // mirrored by its contents, not recreated as a link.
            if (fs.statSync(from).isDirectory()) {
              mirror(from, relPath);
            } else {
              const to = path.join(OUTPUT_DIR, rel, outName(item.name));
              fs.mkdirSync(path.dirname(to), { recursive: true });
              fs.copyFileSync(from, to);
            }
          });
        }
      });
    };

    safely(() => fs.mkdirSync(OUTPUT_DIR, { recursive: true }));

    // If /input is a single file, its partner is /output/input.out;
    // if it is missing or unreadable, mirror() simply finds nothing.
    let inputIsFile = false;
    safely(() => {
      inputIsFile = fs.statSync(INPUT_DIR).isFile();
    });
    if (inputIsFile) {
      safely(() =>
        fs.copyFileSync(INPUT_DIR, path.join(OUTPUT_DIR, "input.out")),
      );
    } else {
      mirror(INPUT_DIR, "");
    }

    // The unconditional write: attempted no matter what happened
    // above, and last so nothing mirrored can overwrite it. The
    // trailing newline makes entry.txt a well-formed text file.
    safely(() => {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
      fs.writeFileSync(path.join(OUTPUT_DIR, "entry.txt"), RECIPE + "\n", "utf8");
    });
  } catch {
    // Last-resort guard: nothing above may crash the program.
  } finally {
    show();
  }
})();
