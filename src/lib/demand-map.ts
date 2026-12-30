import { z } from "zod";

export const demandAreas = {
  "all-paris": "Anywhere in Paris",
  "north-paris": "North Paris",
  "west-paris": "West Paris",
  downtown: "Downtown",
  "east-paris": "East Paris",
  "south-paris": "South Paris",
} as const;

export const demandCategories = {
  groceries: "Groceries & everyday essentials",
  dining: "Restaurants & cafés",
  health: "Health care & pharmacies",
  childcare: "Childcare & family services",
  fitness: "Fitness & recreation",
  retail: "Shopping & local retail",
  trades: "Home services & trades",
  transit: "Transportation & accessibility",
  public: "Parks & public amenities",
} as const;

export const areaKeys = Object.keys(demandAreas) as [keyof typeof demandAreas, ...Array<keyof typeof demandAreas>];
export const categoryKeys = Object.keys(demandCategories) as [keyof typeof demandCategories, ...Array<keyof typeof demandCategories>];
export const demandBallotSchema = z.object({
  area: z.enum(areaKeys),
  categories: z.array(z.enum(categoryKeys)).min(1).max(3).refine((values) => new Set(values).size === values.length),
}).strict();

export type DemandBallot = z.infer<typeof demandBallotSchema>;
export type DemandArea = DemandBallot["area"];
export type DemandCategory = DemandBallot["categories"][number];
export type ResultArea = "town" | Exclude<DemandArea, "all-paris">;

// SQL returns only lower bounds in bands of five; null means fewer than five.
// Validate the entire response before exposing any data to the browser.
const band = z.number().int().min(5).refine((n) => n % 5 === 0);
export const demandSnapshotSchema = z.object({
  voted: z.boolean(),
  areas: z.array(z.object({
    area: z.enum(["town", "north-paris", "west-paris", "downtown", "east-paris", "south-paris"]),
    participants: band.nullable(),
    priorities: z.array(z.object({ category: z.enum(categoryKeys), lower: band }).strict()),
  }).strict()).length(6).refine((rows) => new Set(rows.map((row) => row.area)).size === 6),
}).strict().refine(({ areas }) => areas.every((row) =>
  new Set(row.priorities.map((p) => p.category)).size === row.priorities.length &&
  row.priorities.every((p) => row.participants !== null && p.lower <= row.participants)
));

export type DemandSnapshot = z.infer<typeof demandSnapshotSchema>;
export const demandBandLabel = (lower: number) => `${lower}–${lower + 4}`;
