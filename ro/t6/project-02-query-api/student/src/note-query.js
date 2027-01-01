import { Op, fn, col, where } from "sequelize";

export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

// Parametrii acceptați de API.
const allowedParameters = [
  "owner",
  "archived",
  "search",
  "sort",
  "fields",
];

// Câmpurile care pot fi selectate.
const allowedFields = [
  "title",
  "owner",
  "archived",
  "updatedAt",
];

// Modurile de sortare permise.
const allowedSorts = [
  "updated_desc",
  "updated_asc",
  "title_asc",
];

// Validăm parametrii înainte de construirea interogării.
function validateQuery(query) {
  for (const [parameter, value] of Object.entries(query)) {
    if (
      !allowedParameters.includes(parameter) ||
      typeof value !== "string"
    ) {
      throw new QueryValidationError(parameter);
    }
  }

  if (query.owner !== undefined && query.owner.trim() === "") {
    throw new QueryValidationError("owner");
  }

  if (
    query.archived !== undefined &&
    query.archived !== "true" &&
    query.archived !== "false"
  ) {
    throw new QueryValidationError("archived");
  }

  if (query.search !== undefined && query.search.trim() === "") {
    throw new QueryValidationError("search");
  }

  if (
    query.sort !== undefined &&
    !allowedSorts.includes(query.sort)
  ) {
    throw new QueryValidationError("sort");
  }

  if (query.fields !== undefined) {
    const fields = query.fields
      .split(",")
      .map((field) => field.trim());

    if (
      fields.some((field) => !allowedFields.includes(field)) ||
      new Set(fields).size !== fields.length
    ) {
      throw new QueryValidationError("fields");
    }

    return fields;
  }

  return undefined;
}

export function buildNoteQuery(query) {
  const fields = validateQuery(query);

  const options = {};
  const filters = [];

  // Filtrăm după proprietarul exact.
  if (query.owner !== undefined) {
    filters.push({
      owner: query.owner.trim(),
    });
  }

  // Convertim explicit șirul în valoare booleană.
  if (query.archived !== undefined) {
    filters.push({
      archived: query.archived === "true",
    });
  }

  // Căutăm literal în titlu, fără interpretarea wildcard-urilor.
  if (query.search !== undefined) {
    const search = query.search.trim();

    filters.push(
      where(
        fn(
          "instr",
          fn("lower", col("title")),
          fn("lower", search),
        ),
        {
          [Op.gt]: 0,
        },
      ),
    );
  }

  // Combinăm toate filtrele cu operatorul AND.
  if (filters.length > 0) {
    options.where = {
      [Op.and]: filters,
    };
  }

  // Stabilim sortarea și departajarea deterministă prin ID.
  switch (query.sort) {
    case "updated_asc":
      options.order = [
        ["updatedAt", "ASC"],
        ["id", "ASC"],
      ];
      break;

    case "title_asc":
      options.order = [
        ["title", "ASC"],
        ["id", "ASC"],
      ];
      break;

        default:
      options.order = [
        ["updatedAt", "DESC"],
        ["id", "ASC"],
      ];
    }

  // Includem întotdeauna ID-ul în proiecția solicitată.
  if (fields !== undefined) {
    options.attributes = ["id", ...fields];
  }

  return options;
}