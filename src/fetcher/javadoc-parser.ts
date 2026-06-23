import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";

/**
 * Parsed method/field info from JavaDoc.
 */
export interface ApiMember {
  name: string;
  returnType: string;
  signature: string;
  description: string;
  deprecated: boolean;
}

/**
 * Parsed class info from JavaDoc.
 */
export interface ApiClass {
  name: string;
  fullName: string;
  superInterfaces: string[];
  methods: ApiMember[];
  fields: ApiMember[];
}

/**
 * Parsed package info.
 */
export interface ApiPackage {
  name: string;
  classes: string[];
}

// ============================================================================
// Overview page (package list)
// ============================================================================

export function parseOverview(html: string): ApiPackage[] {
  const $ = cheerio.load(html);
  const packages: ApiPackage[] = [];

  // Table-based (kodevelopment)
  $("table.summary-table tbody tr").each((_, row) => {
    const name = $(row).find("th.col-first a, td.col-first a").text().trim();
    if (name) packages.push({ name, classes: [] });
  });

  // Div-based (goodbird)
  if (packages.length === 0) {
    $(".summary-table .col-first a").each((_, el) => {
      const name = $(el).text().trim();
      if (name) packages.push({ name, classes: [] });
    });
  }

  return packages;
}

// ============================================================================
// Package summary page (class list)
// ============================================================================

export function parsePackageSummary(html: string): string[] {
  const $ = cheerio.load(html);
  const classes: string[] = [];

  // Table-based
  $("table.summary-table tbody tr").each((_, row) => {
    const name = $(row).find("th.col-first a, td.col-first a").text().trim();
    if (name) classes.push(name);
  });

  // Div-based
  if (classes.length === 0) {
    $(".summary-table .col-first a").each((_, el) => {
      const name = $(el).text().trim();
      if (name) classes.push(name);
    });
  }

  return classes;
}

// ============================================================================
// Class detail page
// ============================================================================

export function parseClassPage(html: string): ApiClass {
  const $ = cheerio.load(html);

  // Class name
  const titleText = $("h1.title").text().trim();
  const nameMatch = titleText.match(/(?:Interface|Class|Enum)\s+(\w+)/);
  const simpleName = nameMatch?.[1] ?? titleText;

  // Full name
  const packageName = $(".package-label-in-type").parent().find("a").text().trim();
  const fullName = packageName ? `${packageName}.${simpleName}` : simpleName;

  // Super interfaces
  const superInterfaces: string[] = [];
  $("dl.notes dt").each((_, dt) => {
    if ($(dt).text().includes("Superinterfaces")) {
      $(dt).next("dd").find("code").each((_, code) => {
        const clean = $(code).text().trim().replace(/<[^>]*>/g, "").trim();
        if (clean) superInterfaces.push(clean);
      });
    }
  });

  // Methods — handle both table-based and div-based
  const methods = parseMethodsTable($);
  const fields = parseFieldsTable($);

  return { name: simpleName, fullName, superInterfaces, methods, fields };
}

/**
 * Parse method summary — handles both table rows and div grid.
 */
function parseMethodsTable($: CheerioAPI): ApiMember[] {
  const methods: ApiMember[] = [];

  // Try table-based first (kodevelopment 1.12.2 and earlier)
  const tableRows = $("section.method-summary table.summary-table tbody tr, #method-summary-table\\.tabpanel table tbody tr");
  if (tableRows.length > 0) {
    tableRows.each((_, row) => {
      const returnType = $(row).find("td.col-first code").text().trim();
      const signature = $(row).find("th.col-second code").text().trim().replace(/\s+/g, " ");
      const description = $(row).find("td.col-last .block").text().trim();
      if (signature) {
        methods.push(buildMember(signature, returnType, description));
      }
    });
    return methods;
  }

  // Div-based (goodbird / newer javadoc)
  const container = $("#method-summary-table\\.tabpanel .summary-table, section.method-summary .summary-table");
  if (container.length > 0) {
    const divs = container.children("div").not(".table-header");
    // Divs come in groups of 3: col-first, col-second, col-last
    for (let i = 0; i < divs.length; i += 3) {
      const returnType = $(divs[i]).find("code").text().trim();
      const signature = $(divs[i + 1]).find("code").text().trim().replace(/\s+/g, " ");
      const description = $(divs[i + 2])?.find(".block").text().trim() ?? "";
      if (signature) {
        methods.push(buildMember(signature, returnType, description));
      }
    }
  }

  return methods;
}

/**
 * Parse field summary — same dual layout handling.
 */
function parseFieldsTable($: CheerioAPI): ApiMember[] {
  const fields: ApiMember[] = [];

  // Table-based
  const tableRows = $("section.field-summary table.summary-table tbody tr");
  if (tableRows.length > 0) {
    tableRows.each((_, row) => {
      const returnType = $(row).find("td.col-first code").text().trim();
      const signature = $(row).find("th.col-second code").text().trim();
      const description = $(row).find("td.col-last .block").text().trim();
      if (signature) {
        fields.push(buildMember(signature, returnType, description));
      }
    });
    return fields;
  }

  // Div-based
  const container = $("section.field-summary .summary-table");
  if (container.length > 0) {
    const divs = container.children("div").not(".table-header");
    for (let i = 0; i < divs.length; i += 3) {
      const returnType = $(divs[i]).find("code").text().trim();
      const signature = $(divs[i + 1]).find("code").text().trim();
      const description = $(divs[i + 2])?.find(".block").text().trim() ?? "";
      if (signature) {
        fields.push(buildMember(signature, returnType, description));
      }
    }
  }

  return fields;
}

function buildMember(signature: string, returnType: string, description: string): ApiMember {
  const name = signature.match(/^(\w+)/)?.[1] ?? signature;
  return { name, returnType, signature, description, deprecated: false };
}

