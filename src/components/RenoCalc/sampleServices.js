// Starter services used when the RenoCalc backend isn't running, so the
// Quote Builder and Proposal Generator can still be tried out.
// These match the seed data in renocalc-backend/db/schema.sql.
import { fetchServices, fetchCategories } from "../../api";

export const sampleCategories = [
  { id: 1, name: "Tile Installation" },
  { id: 2, name: "Painting" },
  { id: 3, name: "Fixtures" },
  { id: 4, name: "Flooring" },
  { id: 5, name: "Drywall" },
];

const rows = [
  // [id, category_id, name, unit, labor_cost, material_cost]
  [1,  1, "Floor tile (per sq ft)",           "sq ft", 4.5,  3.2],
  [2,  1, "Wall tile (per sq ft)",            "sq ft", 6.0,  4.0],
  [3,  1, "Tile removal (per sq ft)",         "sq ft", 2.5,  0.0],
  [4,  2, "Interior wall paint (per sq ft)",  "sq ft", 1.5,  0.8],
  [5,  2, "Ceiling paint (per sq ft)",        "sq ft", 2.0,  0.9],
  [6,  2, "Cabinet painting (per door)",      "door",  35.0, 12.0],
  [7,  3, "Toilet installation",              "unit",  150.0, 220.0],
  [8,  3, "Faucet installation",              "unit",  85.0, 120.0],
  [9,  3, "Light fixture installation",       "unit",  65.0,  90.0],
  [10, 4, "Hardwood install (per sq ft)",     "sq ft", 5.5,  7.0],
  [11, 4, "LVP install (per sq ft)",          "sq ft", 3.0,  3.5],
  [12, 5, "Drywall patch (per sq ft)",        "sq ft", 4.0,  1.5],
  [13, 5, "Full drywall install (per sq ft)", "sq ft", 3.5,  2.0],
];

export const sampleServices = rows.map(([id, category_id, name, unit, labor_cost, material_cost]) => ({
  id,
  category_id,
  category: sampleCategories.find(c => c.id === category_id).name,
  name,
  unit,
  labor_cost: labor_cost.toFixed(2),     // the API returns DECIMAL columns as strings
  material_cost: material_cost.toFixed(2),
}));

// Loads services from the backend, or the sample list if it can't be reached.
// Returns { services, categories, usingSample }.
export async function loadServices() {
  try {
    const [services, categories] = await Promise.all([fetchServices(), fetchCategories()]);
    return { services, categories, usingSample: false };
  } catch {
    return { services: sampleServices, categories: sampleCategories, usingSample: true };
  }
}
