export function createReportPipeline({
  clock,
  createRequestId,
  logger,
}) {
  // Identificăm cererea și măsurăm durata răspunsului.
  function observe(req, res, next) {
    const receivedId = req.get("X-Request-Id")?.trim();
    const requestId = receivedId || createRequestId();

    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    const startTime = clock.now();
    let durationMs;
    let logged = false;

    // Calculăm durata o singură dată.
    function getDuration() {
      if (durationMs === undefined) {
        durationMs = Math.max(0, clock.now() - startTime);
      }

      return durationMs;
    }

    // Stabilim durata imediat înainte de trimiterea antetelor.
    const originalWriteHead = res.writeHead;

    res.writeHead = function (...args) {
      this.setHeader("X-Response-Time-Ms", String(getDuration()));

      return originalWriteHead.apply(this, args);
    };

    // Înregistrăm o singură finalizare pentru fiecare cerere.
    function logRequest(outcome) {
      if (logged) {
        return;
      }

      logged = true;

      res.off("finish", onFinish);
      res.off("close", onClose);

      try {
        logger.info({
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: getDuration(),
          outcome,
        });
      } catch (error) {
        next(error);
      }
    }

    function onFinish() {
      logRequest("completed");
    }

    function onClose() {
      logRequest(res.writableFinished ? "completed" : "aborted");
    }

    // Înregistrăm listenerele înainte de delegare.
       res.once("finish", onFinish);
       res.once("close", onClose);

    return next();
  }

  // Verificăm dacă cererea folosește application/json.
  function requireJson(req, res, next) {
    if (!req.is("application/json")) {
      return res.status(415).json({
        error: {
          code: "json_required",
          message: "Content-Type trebuie să fie application/json",
          requestId: req.requestId,
        },
      });
    }

    return next();
  }

  // Verificăm și normalizăm datele raportului.
  function validateReport(req, res, next) {
    const body = req.body;

    function validationFailed(message) {
      return res.status(400).json({
        error: {
          code: "validation_failed",
          message,
          requestId: req.requestId,
        },
      });
    }

    if (
      body === null ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return validationFailed("Corpul trebuie să fie un obiect JSON");
    }

    // Acceptăm exact câmpurile summary și severity.
    if (
      Object.keys(body).length !== 2 ||
      !Object.hasOwn(body, "summary") ||
      !Object.hasOwn(body, "severity")
    ) {
      return validationFailed("Câmpurile obligatorii sunt summary și severity");
    }

    if (
      typeof body.summary !== "string" ||
      body.summary.trim() === ""
    ) {
      return validationFailed("Rezumatul este obligatoriu");
    }

    const allowedSeverities = ["low", "medium", "high"];

    if (!allowedSeverities.includes(body.severity)) {
      return validationFailed("Nivelul de severitate este invalid");
    }

    // Curățăm datele și împiedicăm modificarea lor ulterioară.
    req.body = Object.freeze({
      summary: body.summary.trim(),
      severity: body.severity,
    });

    return next();
  }

  // Ordinea de executare a middleware-urilor.
  return [observe, requireJson, validateReport];
}