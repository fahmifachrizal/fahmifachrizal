// Runs after `next build`. If the questions database could not be reached, the
// /learn pages were built without data (see components/learn/unavailable.tsx).
// Record that as out/learn-unavailable so the web server can answer 503 for
// /learn while the file exists. A normal build removes any stale marker.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs"

const marker = "out/learn-unavailable"
const page = "out/learn.html"

rmSync(marker, { force: true })

if (existsSync(page) && readFileSync(page, "utf8").includes("data-learn-unavailable")) {
  writeFileSync(marker, "")
  console.warn(
    "[learn] The questions database was unreachable: /learn was built without data.\n" +
      "[learn] Wrote out/learn-unavailable; the web server answers 503 for /learn while it exists."
  )
} else {
  console.log("[learn] The questions database was reachable: /learn built with data.")
}
