// A JSON Schema validator for the keywords the site's own schemas use and
// no others. A schema naming any keyword not handled here is refused, so an
// edit to a schema can never be silently ignored by this check: support the
// keyword here first. No dependencies, as the site has no npm.
//
// Stricter than JSON Schema in one way: a field the schema does not name is
// a problem. The published schemas let a reader ignore one, but this site
// must not publish a field it has not described.
//
// usage: const { validate } = require("./schema-check.js");
//        validate(schema, data)  -> a list of problems, empty when valid
"use strict";

const ANNOTATIONS = new Set(["$schema", "$id", "title", "description"]);
const KEYWORDS = new Set(["$ref", "$defs", "type", "required", "properties", "items", "const", "enum",
  "minItems", "maxItems", "minLength", "minimum", "maximum", "pattern"]);
const DEFS = "#/$defs/";

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (Number.isInteger(v)) return "integer";
  return typeof v;
}

function sameJson(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// Every keyword in the schema, at every depth, must be one this file handles,
// and every $ref must lead to one of the schema's own $defs.
function checkSchema(schema, where, defs) {
  const problems = [];
  for (const key of Object.keys(schema)) {
    if (!ANNOTATIONS.has(key) && !KEYWORDS.has(key)) problems.push(`${where}: schema keyword "${key}" is not supported by tools/schema-check.js`);
  }
  if (schema.$ref !== undefined && !(schema.$ref.startsWith(DEFS) && schema.$ref.slice(DEFS.length) in defs)) {
    problems.push(`${where}: no such $ref as ${schema.$ref}`);
  }
  for (const group of ["properties", "$defs"]) {
    for (const [name, sub] of Object.entries(schema[group] || {})) problems.push(...checkSchema(sub, `${where}.${group}.${name}`, defs));
  }
  if (schema.items) problems.push(...checkSchema(schema.items, `${where}.items`, defs));
  return problems;
}

function check(schema, data, at, out, defs) {
  if (schema.$ref) check(defs[schema.$ref.slice(DEFS.length)], data, at, out, defs);
  if (schema.const !== undefined && !sameJson(schema.const, data)) out.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.some((e) => sameJson(e, data))) out.push(`${at}: ${JSON.stringify(data)} is not one of ${schema.enum.join(", ")}`);
  if (schema.type) {
    const t = typeOf(data);
    if (t !== schema.type && !(schema.type === "number" && t === "integer")) { out.push(`${at}: must be ${schema.type}, is ${t}`); return; }
  }
  if (typeof data === "number") {
    if (schema.minimum !== undefined && data < schema.minimum) out.push(`${at}: less than ${schema.minimum}`);
    if (schema.maximum !== undefined && data > schema.maximum) out.push(`${at}: more than ${schema.maximum}`);
  }
  if (typeof data === "string") {
    if (schema.minLength !== undefined && data.length < schema.minLength) out.push(`${at}: shorter than ${schema.minLength}`);
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(data)) out.push(`${at}: ${JSON.stringify(data)} does not match ${schema.pattern}`);
  }
  if (Array.isArray(data)) {
    if (schema.minItems !== undefined && data.length < schema.minItems) out.push(`${at}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && data.length > schema.maxItems) out.push(`${at}: more than ${schema.maxItems} items`);
    if (schema.items) data.forEach((item, i) => check(schema.items, item, `${at}[${i}]`, out, defs));
  }
  if (typeOf(data) === "object" && (schema.properties || schema.required)) {
    const props = schema.properties || {};
    for (const key of schema.required || []) if (!(key in data)) out.push(`${at}: missing "${key}"`);
    for (const [key, value] of Object.entries(data)) {
      if (Object.hasOwn(props, key)) check(props[key], value, `${at}.${key}`, out, defs);
      else out.push(`${at}: "${key}" is not in the schema`);
    }
  }
}

function validate(schema, data) {
  const defs = schema.$defs || {};
  const refused = checkSchema(schema, "schema", defs);
  if (refused.length) return refused;
  const out = [];
  check(schema, data, "$", out, defs);
  return out;
}

module.exports = { validate };
