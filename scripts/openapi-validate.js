#!/usr/bin/env node
// scripts/openapi-validate.js — validation for openapi.yaml, with no new
// network dependency beyond js-yaml (already in the dev tree).
//
// Two jobs, both reachable from the jest suite (tests/openapi-contract.test.js)
// so they run wherever `npm test` runs:
//
//   1. validateDocument() — the document itself is a well-formed OpenAPI 3.0
//      file: it parses, declares 3.0.x, carries info/paths, every operation has
//      a unique operationId, described responses and a security declaration
//      (explicitly `[]` when public, matching Redocly's `security-defined`
//      rule), every `$ref` resolves, and every `required` entry names a
//      property the schema actually declares. A spec the CI linter rejects can
//      no longer pass the local gates.
//
//   2. describeDrift() — a live response body is checked against a schema from
//      this document, so spec-vs-implementation divergence is a visible,
//      enumerable list instead of an invisible condition. See MBQDM04-15.
//
// Run standalone with `npm run validate` (exit 1 on any problem).

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");

const SPEC_PATH = path.join(__dirname, "..", "openapi.yaml");
const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

function loadSpec(specPath = SPEC_PATH) {
  const text = fs.readFileSync(specPath, "utf8");
  // js-yaml 3.x exposes safeLoad; 4.x made load safe and dropped safeLoad.
  const parse = typeof yaml.safeLoad === "function" ? yaml.safeLoad : yaml.load;
  return parse(text);
}

function resolveRef(spec, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return undefined;
  return ref
    .slice(2)
    .split("/")
    .reduce((node, key) => (node == null ? undefined : node[key.replace(/~1/g, "/").replace(/~0/g, "~")]), spec);
}

function deref(spec, schema, seen = new Set()) {
  while (schema && schema.$ref) {
    if (seen.has(schema.$ref)) return undefined;
    seen.add(schema.$ref);
    schema = resolveRef(spec, schema.$ref);
  }
  return schema;
}

function walk(node, visit, location = "") {
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, visit, `${location}[${i}]`));
    return;
  }
  if (node && typeof node === "object") {
    visit(node, location);
    for (const [key, value] of Object.entries(node)) {
      walk(value, visit, location ? `${location}.${key}` : key);
    }
  }
}

/**
 * Structural validation of the OpenAPI document.
 * @returns {string[]} one line per problem; empty array means valid.
 */
function validateDocument(spec) {
  const problems = [];

  if (!spec || typeof spec !== "object") {
    return ["document did not parse into an object"];
  }
  if (!/^3\.0\.\d+$/.test(String(spec.openapi || ""))) {
    problems.push(`openapi: expected a 3.0.x version string, got ${JSON.stringify(spec.openapi)}`);
  }
  if (!spec.info || !spec.info.title || !spec.info.version) {
    problems.push("info: title and version are required");
  }
  if (!spec.paths || Object.keys(spec.paths).length === 0) {
    problems.push("paths: at least one path is required");
  }

  const operationIds = new Map();
  for (const [route, pathItem] of Object.entries(spec.paths || {})) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem && pathItem[method];
      if (!operation) continue;
      const where = `${method.toUpperCase()} ${route}`;

      if (!operation.operationId) {
        problems.push(`${where}: missing operationId (generators need it for method names)`);
      } else if (operationIds.has(operation.operationId)) {
        problems.push(`${where}: operationId "${operation.operationId}" is already used by ${operationIds.get(operation.operationId)}`);
      } else {
        operationIds.set(operation.operationId, where);
      }

      const responses = operation.responses || {};
      if (Object.keys(responses).length === 0) {
        problems.push(`${where}: at least one response is required`);
      }
      for (const [status, response] of Object.entries(responses)) {
        if (!response || !response.description) {
          problems.push(`${where} ${status}: response is missing a description`);
        }
      }

      // Redocly's default `recommended` ruleset fails the build on
      // `security-defined`: "Every operation should have security defined on
      // it or on the root level." An operation that is genuinely public must
      // say so with an explicit `security: []` rather than by omission, so
      // "public" is a decision in the document instead of an oversight.
      const declaresSecurity = Object.prototype.hasOwnProperty.call(operation, "security");
      if (!declaresSecurity && !Array.isArray(spec.security)) {
        problems.push(
          `${where}: no security defined on the operation or at the root (use "security: []" if the operation is deliberately public)`
        );
      } else if (declaresSecurity && !Array.isArray(operation.security)) {
        problems.push(`${where}: security must be an array of requirement objects (use "security: []" if the operation is deliberately public)`);
      }

      for (const securityRequirement of Array.isArray(operation.security) ? operation.security : []) {
        for (const schemeName of Object.keys(securityRequirement || {})) {
          if (!((spec.components || {}).securitySchemes || {})[schemeName]) {
            problems.push(`${where}: security scheme "${schemeName}" is not defined in components.securitySchemes`);
          }
        }
      }
    }
  }

  // Every $ref in the document resolves, and every `required` entry names a
  // declared property (a typo there generates a field no server ever sends).
  walk(spec, (node, location) => {
    if (typeof node.$ref === "string" && resolveRef(spec, node.$ref) === undefined) {
      problems.push(`${location || "(root)"}: $ref "${node.$ref}" does not resolve`);
    }
    if (Array.isArray(node.required) && node.properties && typeof node.properties === "object") {
      for (const name of node.required) {
        if (!(name in node.properties)) {
          problems.push(`${location || "(root)"}: required lists "${name}", which is not a declared property`);
        }
      }
    }
  });

  return problems;
}

function describeType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function join(parent, key) {
  return parent ? `${parent}.${key}` : key;
}

function checkInstance(value, schema, spec, location, out) {
  const resolved = deref(spec, schema);
  if (!resolved) return;

  switch (resolved.type) {
    case "object": {
      if (describeType(value) !== "object") {
        out.push(`${location || "(root)"}: expected object, got ${describeType(value)}`);
        return;
      }
      const properties = resolved.properties || {};
      for (const name of resolved.required || []) {
        if (!(name in value)) out.push(`${join(location, name)}: missing required property`);
      }
      for (const [key, child] of Object.entries(value)) {
        if (properties[key]) checkInstance(child, properties[key], spec, join(location, key), out);
        else out.push(`${location || "(root)"}: unexpected property "${key}" (not described by the schema)`);
      }
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        out.push(`${location || "(root)"}: expected array, got ${describeType(value)}`);
        return;
      }
      // Element paths are index-free (`accounts[]`) so the drift list stays a
      // set of distinct problems rather than one line per fixture row.
      for (const item of value) checkInstance(item, resolved.items, spec, `${location}[]`, out);
      return;
    }
    case "string": {
      if (typeof value !== "string") {
        out.push(`${location}: expected string, got ${describeType(value)}`);
        return;
      }
      if (Array.isArray(resolved.enum) && !resolved.enum.includes(value)) {
        out.push(`${location}: ${JSON.stringify(value)} is not one of [${resolved.enum.join(", ")}]`);
      }
      if (resolved.format === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        out.push(`${location}: ${JSON.stringify(value)} is not a yyyy-MM-dd date`);
      }
      return;
    }
    case "integer":
    case "number": {
      if (typeof value !== "number" || Number.isNaN(value)) {
        out.push(`${location}: expected number, got ${describeType(value)}`);
      } else if (resolved.type === "integer" && !Number.isInteger(value)) {
        out.push(`${location}: expected integer, got ${value}`);
      }
      return;
    }
    case "boolean": {
      if (typeof value !== "boolean") out.push(`${location}: expected boolean, got ${describeType(value)}`);
      return;
    }
    default:
      // No `type` declared — nothing to assert.
      return;
  }
}

/**
 * Check a response body against a schema from the document.
 * @returns {string[]} sorted, de-duplicated divergences; empty means conformant.
 */
function describeDrift(value, schema, spec) {
  const out = [];
  checkInstance(value, schema, spec, "", out);
  return [...new Set(out)].sort();
}

function schemaFor(spec, name) {
  const schema = ((spec.components || {}).schemas || {})[name];
  if (!schema) throw new Error(`openapi.yaml has no components.schemas.${name}`);
  return schema;
}

module.exports = { SPEC_PATH, loadSpec, resolveRef, validateDocument, describeDrift, schemaFor };

if (require.main === module) {
  let spec;
  try {
    spec = loadSpec();
  } catch (error) {
    console.error(`openapi.yaml failed to parse: ${error.message}`);
    process.exit(1);
  }

  const problems = validateDocument(spec);
  if (problems.length > 0) {
    console.error(`openapi.yaml is not a valid OpenAPI 3.0 document (${problems.length} problem(s)):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  const paths = Object.keys(spec.paths || {}).length;
  const schemas = Object.keys((spec.components || {}).schemas || {}).length;
  console.log(`openapi.yaml: valid OpenAPI ${spec.openapi} document (${paths} path(s), ${schemas} schema(s)).`);
}
