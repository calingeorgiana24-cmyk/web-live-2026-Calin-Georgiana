import { Router } from "express";
import {
  InvalidQueryError,
  JsonRequiredError,
  RegistrationBodyError,
} from "./errors.js";

// Tipurile de bilete acceptate.
const allowedTicketTypes = [
  "standard",
  "student",
  "speaker",
];

// Parametrii acceptați pentru listarea înscrierilor.
const allowedParameters = [
  "ticketType",
  "limit",
  "offset",
];

// Validăm și transformăm parametrii de paginare.
function parseInteger(value, defaultValue, min, max) {
  if (value === undefined) {
    return defaultValue;
  }

  // Acceptăm doar reprezentări zecimale întregi.
  if (
    typeof value !== "string" ||
    !/^(0|[1-9][0-9]*)$/.test(value)
  ) {
    throw new InvalidQueryError();
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    throw new InvalidQueryError();
  }

  return number;
}

// Validăm filtrele și paginarea înaintea apelării serviciului.
function parseQuery(query) {
  for (const [parameter, value] of Object.entries(query)) {
    if (
      !allowedParameters.includes(parameter) ||
      typeof value !== "string"
    ) {
      throw new InvalidQueryError();
    }
  }

  // Verificăm tipul biletului.
  const ticketType = query.ticketType;

  if (
    ticketType !== undefined &&
    !allowedTicketTypes.includes(ticketType)
  ) {
    throw new InvalidQueryError();
  }

  // Stabilim valorile implicite și limitele paginării.
  const limit = parseInteger(query.limit, 20, 1, 50);

  const offset = parseInteger(
    query.offset,
    0,
    0,
    Number.MAX_SAFE_INTEGER
  );

  return {
    ticketType,
    limit,
    offset,
  };
}

// Validăm corpul cererii de înscriere.
function validateBody(body) {
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    !Object.hasOwn(body, "ticketType") ||
    !allowedTicketTypes.includes(body.ticketType)
  ) {
    throw new RegistrationBodyError();
  }

  return body.ticketType;
}

// Păstrăm numai câmpurile publice ale înscrierii.
function publicRegistration(registration) {
  return {
    sessionId: registration.sessionId,
    attendeeId: registration.attendeeId,
    ticketType: registration.ticketType,
    registeredAt: registration.registeredAt,
  };
}

export function createRegistrationRouter({ service }) {
  // Preluăm și parametrii din ruta părinte.
  const router = Router({ mergeParams: true });

  // Listăm înscrierile unei sesiuni.
  router.get("/", async (req, res) => {
    const { sessionId } = req.params;

    const {
      ticketType,
      limit,
      offset,
    } = parseQuery(req.query);

    // Transmitem serviciului numai parametrii validați.
    const result = await service.list({
      sessionId,
      ticketType,
      limit,
      offset,
    });

    // Numărul total este calculat înainte de paginare.
    return res.status(200).json({
      data: result.data.map(publicRegistration),
      page: {
        limit,
        offset,
        count: result.count,
      },
    });
  });

  // Creăm sau actualizăm înscrierea unui participant.
  router.put("/:attendeeId", async (req, res) => {
    // Verificăm tipul conținutului primit.
    if (!req.is("application/json")) {
      throw new JsonRequiredError();
    }

    // Identitatea înscrierii este preluată din cale.
    const { sessionId, attendeeId } = req.params;

    const ticketType = validateBody(req.body);

    const result = await service.put({
      sessionId,
      attendeeId,
      ticketType,
    });

    const data = publicRegistration(result.registration);

    // Pentru o înscriere nouă trimitem și locația resursei.
    if (result.outcome === "created") {
      return res
        .status(201)
        .location(`${req.baseUrl}/${encodeURIComponent(attendeeId)}`)
        .json({ data });
    }

    // Înscrierile existente sau actualizate întorc 200.
    return res.status(200).json({ data });
  });

  // Eliminăm înscrierea participantului.
  router.delete("/:attendeeId", async (req, res) => {
    const { sessionId, attendeeId } = req.params;

    await service.remove({
      sessionId,
      attendeeId,
    });

    // Ștergerea repetată păstrează aceeași stare finală.
    return res.status(204).end();
  });

  return router;
}