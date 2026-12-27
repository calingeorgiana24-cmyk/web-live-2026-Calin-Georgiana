export function renderTasks(tasks, { document, list }) {
  // Golim lista înainte de fiecare randare.
  list.replaceChildren();

  // Afișăm un mesaj dacă nu există sarcini.
  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Nu există sarcini.";

    list.append(empty);
    return;
  }

  for (const task of tasks) {
    // Creăm rândul sarcinii.
    const row = document.createElement("li");
    row.dataset.taskId = task.id;

    if (task.completed) {
      row.classList.add("completed");
    }

    // Creăm checkboxul.
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.dataset.action = "toggle";
    checkbox.setAttribute("aria-label", task.title);

    // Inserăm titlul în siguranță.
    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    // Creăm butonul de ștergere.
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = "delete";

    const buttonText = document.createElement("span");
    buttonText.textContent = "Șterge";

    button.append(buttonText);

    // Adăugăm elementele în listă.
    row.append(checkbox, title, button);
    list.append(row);
  }
}

export function bindTaskEvents({ form, list, onAdd, onToggle, onDelete }) {
  // Gestionăm adăugarea unei sarcini.
  function handleSubmit(event) {
    event.preventDefault();

    const title = form.elements.title.value.trim();

    if (title === "") {
      return;
    }

    onAdd(title);
    form.reset();
  }

  // Gestionăm clickurile prin delegare.
  function handleClick(event) {
    const action = event.target.closest("[data-action]");

    if (!action) {
      return;
    }

    const row = action.closest("[data-task-id]");

    if (!row) {
      return;
    }

    const id = row.dataset.taskId;
    if (action.dataset.action === "toggle") {
      onToggle(id);
    } else if (action.dataset.action === "delete") {
      onDelete(id);
    }
  }

  // Înregistrăm cei doi ascultători.
  form.addEventListener("submit", handleSubmit);
  list.addEventListener("click", handleClick);

  // Eliminăm ascultătorii folosind aceleași referințe.
  return function unbind() {
    form.removeEventListener("submit", handleSubmit);
    list.removeEventListener("click", handleClick);
  };
}