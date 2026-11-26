/**
 * Regression check for the "Add New Hostel" form's fixed-choice fields.
 *
 * Run: node scripts/checkHostelFormOptions.mjs
 *
 * The registration form offers a fixed list of values for some fields
 * (security deposit type, flooring type, guest policy, ...). The API
 * validates those fields against its own list, and rejects anything it
 * does not recognise. So an option the form offers but the API does not
 * accept is a dead end for the owner - the submission is refused with a
 * validation error naming a field they think they filled in correctly.
 *
 * This script reads the option values straight out of the form components
 * and checks each one against the API's schema.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const { createHostelSchema } = await import(
  pathToFileURL(
    path.join(root, "EasyToFindEdu-Backend/src/validators/hostel.validator.js")
  ).href
);

const STEP_DIR = path.join(root, "easytofindedu-web/src/components/hostel");

/**
 * The form fields that map onto a fixed set of values, and where that set
 * lives in the submitted payload.
 */
const FIXED_CHOICE_FIELDS = [
  { field: "hostel_type", step: "Step1BasicInfo.tsx" },
  { field: "rent.security_deposit_type", step: "Step2AddressRent.tsx" },
  { field: "building_details.flooring_type", step: "Step1BasicInfo.tsx" },
  { field: "rules.guest_policy", step: "Step4NearbyRules.tsx" },
  { field: "contact_info.owner_gender", step: "Step1BasicInfo.tsx" },
  { field: "warden.gender", step: "Step1BasicInfo.tsx" },
];

/**
 * Reads the `<option value="...">` entries of the <select> bound to
 * `formData.<path>`.
 */
function selectOptions(src, path) {
  // Each <select> starts with a tag containing value={formData.<path>} and
  // ends at the matching </select>.
  const selectRe = new RegExp(
    `<select\\b[^>]*value=\\{formData\\.${path.replace(/\./g, "\\.")}\\}[^>]*>([\\s\\S]*?)</select>`,
    "g"
  );
  const options = [];
  let match;
  while ((match = selectRe.exec(src)) !== null) {
    for (const opt of match[1].matchAll(/<option\s+value="([^"]*)"/g)) {
      options.push(opt[1]);
    }
  }
  return options;
}

/** Sets a dotted path on an object. */
function setPath(obj, path, value) {
  const parts = path.split(".");
  let node = obj;
  for (const part of parts.slice(0, -1)) {
    node[part] ??= {};
    node = node[part];
  }
  node[parts.at(-1)] = value;
}

/** A payload that satisfies every other required field. */
const base = {
  name: "Test Hostel",
  description: "A test hostel",
  address: {
    line1: "12 Test Street",
    line2: "",
    area: "Patna",
    subarea: "",
    pincode: "800001",
    city: "Patna",
    state: "Bihar",
  },
  location: { type: "Point", coordinates: null },
  rent: { security_deposit_type: "one_month_fee", registration_fee: 0 },
  rooms: [
    {
      room_type: "single_sharing_wall",
      total_beds: 10,
      available_beds_count: 10,
      monthly_rent: 5000,
      is_available: true,
      ac: false,
    },
  ],
  meal_plans: [
    { frequency: "3_times", meal_type: "veg", service_type: "in_house_kitchen" },
  ],
  contact_info: {
    phone: "9876543210",
    alternative_phone: "",
    additional_phones: [],
    email: "owner@example.com",
    owner_name: "Test Owner",
    owner_age: "40",
    owner_gender: "male",
  },
  warden: {
    name: "Test Warden",
    contact_number: "9876543211",
    alternative_contact: "",
    additional_contacts: [],
    email: "warden@example.com",
    gender: "male",
    age: "35",
  },
  nearby_distances: { institutes: [], landmarks: [] },
};

let failed = false;

for (const { field, step } of FIXED_CHOICE_FIELDS) {
  const file = path.join(STEP_DIR, step);
  if (!fs.existsSync(file)) {
    failed = true;
    console.error(`FAIL ${field}: ${step} not found`);
    continue;
  }
  const src = fs.readFileSync(file, "utf8");
  const options = selectOptions(src, field);

  if (!options.length) {
    failed = true;
    console.error(`FAIL ${field}: no <select> options found in ${step}`);
    continue;
  }

  for (const option of options) {
    if (!option) continue; // the "Select ..." placeholder
    const payload = JSON.parse(JSON.stringify(base));
    setPath(payload, field, option);

    const { error } = createHostelSchema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    const rejected = (error?.details ?? []).filter((d) =>
      d.path.join(".").startsWith(field.split(".")[0])
    );

    if (rejected.length) {
      failed = true;
      console.error(
        `FAIL ${field} = "${option}" is offered by the form but rejected by the API: ${rejected[0].message.slice(0, 120)}`
      );
    } else {
      console.log(`PASS ${field} = "${option}"`);
    }
  }
}

process.exit(failed ? 1 : 0);
