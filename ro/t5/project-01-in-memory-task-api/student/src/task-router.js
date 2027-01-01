import { Router } from "express";

export function createTaskRouter({ repository }) {
  const router = Router();

  // Răspuns standard pentru o sarcină inexistentă.
  function taskNotFound(res) {
    return res.status(404).json({
      error: {
        code: "task_not_found",
        message: "Sarcina nu a fost găsită",
      },
    });
  }

  // Răspuns standard pentru date invalide.
  function validationFailed(res, message) {
    return res.status(400).json({
      error: {
        code: "validation_failed",
        message,
      },
    });
  }

  // Verificăm tipul și structura corpului cererii.
  function validateBody(req, res, next) {
    if (!req.is("application/json")) {
      return res.status(415).json({
        error: {
          code: "json_required",
          message: "Content-Type trebuie să fie application/json",
        },
      });
    }

    const body = req.body;

    if (
      body === null ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return validationFailed(res, "Corpul trebuie să fie un obiect JSON");
    }

    const fields = Object.keys(body);

    const allowedFields =
      req.method === "POST"
        ? ["title"]
        : ["title", "completed"];

    if (fields.length === 0) {
      return validationFailed(res, "Corpul nu poate fi gol");
    }

    if (fields.some((field) => !allowedFields.includes(field))) {
      return validationFailed(res, "Câmpuri necunoscute");
    }

    // Titlul trebuie să fie un șir de caractere nevid.
    if (
      Object.hasOwn(body, "title") &&
      (typeof body.title !== "string" || body.title.trim() === "")
    ) {
      return validationFailed(res, "Titlul este obligatoriu");
    }

    // Acceptăm doar valorile booleene true și false.
    if (
      Object.hasOwn(body, "completed") &&
      typeof body.completed !== "boolean"
    ) {
      return validationFailed(res, "completed trebuie să fie boolean");
    }

    return next();
  }

  // GET /api/tasks - listarea sarcinilor.
  router.get("/", async (req, res) => {
    const tasks = await repository.list();

    return res.status(200).json({ data: tasks });
  });

  // GET /api/tasks/:taskId - citirea unei sarcini.
  router.get("/:taskId", async (req, res) => {
    const task = await repository.findById(req.params.taskId);

    if (task === null) {
      return taskNotFound(res);
    }

    return res.status(200).json({ data: task });
  });

  // POST /api/tasks - crearea unei sarcini.
  router.post("/", validateBody, async (req, res) => {
    const task = await repository.create({
      title: req.body.title.trim(),
      completed: false,
    });

    return res
      .status(201)
      .location(`/api/tasks/${task.id}`)
      .json({ data: task });
  });

  // PATCH /api/tasks/:taskId - modificarea unei sarcini.
  router.patch("/:taskId", validateBody, async (req, res) => {
    const changes = {};

    // Modificăm doar câmpurile primite.
    if (Object.hasOwn(req.body, "title")) {
      changes.title = req.body.title.trim();
    }

    if (Object.hasOwn(req.body, "completed")) {
      changes.completed = req.body.completed;
    }

    const task = await repository.update(
      req.params.taskId,
      changes,
    );

    if (task === null) {
      return taskNotFound(res);
    }

    return res.status(200).json({ data: task });
  });

  // DELETE /api/tasks/:taskId - ștergerea unei sarcini.
  router.delete("/:taskId", async (req, res) => {
    const removed = await repository.remove(req.params.taskId);

    if (!removed) {
      return taskNotFound(res);
    }

    // Răspuns fără corp și fără Content-Type.
    return res.status(204).end();
  });

  return router;
}