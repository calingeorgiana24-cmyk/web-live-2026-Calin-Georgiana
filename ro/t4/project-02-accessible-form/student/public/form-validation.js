export function validateEnrollment(input = {}) {
  // Eliminăm spațiile de la începutul și sfârșitul textului.
  // Creăm un obiect nou pentru a păstra datele originale.
  const values = {
    name: (input.name ?? "").trim(),
    email: (input.email ?? "").trim(),
    track: input.track,
    terms: input.terms,
  };

  const errors = {};

  // Verificăm dacă numele este completat.
  if (!values.name) {
    errors.name = "Enter your name";
  }

  // Verificăm formatul simplificat al adresei de email.
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(values.email)) {
    errors.email = "Enter a valid email address";
  }

  // Acceptăm doar cele două opțiuni disponibile.
  if (values.track !== "frontend" && values.track !== "backend") {
    errors.track = "Choose a learning track";
  }

  // Verificăm acceptarea explicită a regulilor.
  if (values.terms !== true) {
    errors.terms = "Accept the lab rules";
  }

  return { values, errors };
}

export function handleSubmission(input, ui) {
  // Validăm datele formularului.
  const { values, errors } = validateEnrollment(input);

  // Afișăm erorile sau le eliminăm dacă formularul este valid.
  ui.setErrors(errors);

  // Mutăm focusul pe sumar dacă există erori.
  if (Object.keys(errors).length > 0) {
    ui.focusSummary();

    return { ok: false, errors };
  }

  // Trimitem datele valide o singură dată.
  ui.submit(values);

  return { ok: true, values };
}