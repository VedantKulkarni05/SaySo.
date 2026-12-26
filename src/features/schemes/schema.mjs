import { z } from "zod";
import policy from "../../../data/release-policy.json" with { type: "json" };
import contract from "../../../data/scheme.schema.json" with { type: "json" };

const text = z.string().regex(/\S/);
const items = z.array(text).min(1).refine(values => new Set(values).size === values.length);
const fields = contract.properties;
export const sourceUrls = fields.source.properties.url.enum;
const rule = fields.conditions.items.properties;
const condition = z.strictObject({
  field: z.enum(rule.field.enum),
  operator: z.enum(rule.operator.enum),
  value: z.number().nonnegative(),
  evidence: text,
});

export const verifiedScheme = z.strictObject({
  id: z.string().regex(new RegExp(fields.id.pattern)),
  source: z.strictObject({
    url: z.enum(sourceUrls),
    title: text,
    retrievedOn: z.iso.date(),
    officialId: text.optional(),
  }),
  status: z.literal("verified"),
  verifiedOn: z.iso.date(),
  department: text,
  summary: text,
  benefits: items,
  eligibility: items,
  documents: items,
  application: text,
  renewal: text.optional(),
  deadline: z.iso.date().optional(),
  conditions: z.array(condition).min(1).refine(values =>
    new Set(values.map(value => JSON.stringify(value))).size === values.length
  ).optional(),
}).refine(record => !Object.hasOwn(policy.excluded, record.id) &&
    !Object.hasOwn(policy.holds, record.id),
  "Scheme excluded from release").refine(record => record.source.retrievedOn <= record.verifiedOn &&
    record.verifiedOn <= new Date().toISOString().slice(0, 10),
  "Verification must fall between retrieval and today");

export const verifiedDataset = z.array(verifiedScheme).refine(records =>
  new Set(records.map(record => record.id)).size === records.length,
  "Duplicate scheme ID");
