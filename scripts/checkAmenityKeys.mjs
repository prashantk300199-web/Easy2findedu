/**
 * Regression check for amenity key drift between the website and the API.
 *
 * Run: node scripts/checkAmenityKeys.mjs
 *
 * The API rejects amenity keys it does not recognise, so a chip in the
 * "Add New Hostel" form that uses a spelling the API does not know fails the
 * whole registration with a 400. This script compares the keys the form can
 * send against the canonical list the API validates against and fails if the
 * form sends anything the API would reject.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const { AMENITY_KEYS } = await import(
  pathToFileURL(
    path.join(root, "EasyToFindEdu-Backend/src/constants/amenities.js")
  ).href
);

const FORM_FILE = path.join(root, "easytofindedu-web/src/lib/hostelFormTypes.ts");
const DETAIL_FILE = path.join(root, "easytofindedu-web/src/pages/HostelDetailPage.tsx");

const canonical = new Set(AMENITY_KEYS);

/** Reads the amenity chips the "Add New Hostel" form can submit. */
function formKeys() {
  const src = fs.readFileSync(FORM_FILE, "utf8");
  const block = src.slice(
    src.indexOf("export const AMENITIES"),
    src.indexOf("export const AMENITY_KEY_ALIASES")
  );
  return [...block.matchAll(/key:\s*"([^"]+)"/g)].map((m) => m[1]);
}

/** Reads the amenity keys the hostel detail page renders. */
function detailKeys() {
  const src = fs.readFileSync(DETAIL_FILE, "utf8");
  const block = src.slice(
    src.indexOf("const AMENITY_GROUPS"),
    src.indexOf("function AmenitiesSection")
  );
  return [...block.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
}

let failed = false;

for (const [label, keys] of [
  ["add-hostel form", formKeys()],
  ["hostel detail page", detailKeys()],
]) {
  const unknown = [...new Set(keys)].filter((k) => !canonical.has(k));
  if (unknown.length) {
    failed = true;
    console.error(`FAIL: ${label} uses keys the API rejects: ${unknown.join(", ")}`);
  } else {
    console.log(
      `PASS: ${label} - ${new Set(keys).size} keys, all accepted by the API.`
    );
  }
}

process.exit(failed ? 1 : 0);
