export async function singleAttempt(fetchImpl, url, signal) {
  let response;

  try {
    response = await fetchImpl(url, { signal });
  } catch (cause) {
    const error = new Error(cause.message, { cause });
    error.retryable = true;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(`request failed: ${response.status}`);
    error.retryable = response.status >= 500;
    throw error;
  }

  return response.json();
}

export async function fetchWithPolicy(url, options = {}) {
  const {
    fetchImpl = fetch,
    timeoutMs = 1000,
    retries = 2,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    createController = () => new AbortController(),
    setTimer = setTimeout,
    clearTimer = clearTimeout,
  } = options;

 for (let attempt = 1; ; attempt++) {
  // Fiecare încercare primește un controller nou.
  const controller = createController();

    // Anulăm cererea dacă depășește timpul permis.
    const timer = setTimer(() => controller.abort(), timeoutMs);

    try {
      return await singleAttempt(fetchImpl, url, controller.signal);
    } catch (error) {
      // Erorile permanente sunt propagate imediat.
      if (!error?.retryable) {
        throw error;
      }

      // Raportăm epuizarea încercărilor.
      if (attempt > retries) {
        throw new Error(
          `request failed after ${attempt} attempts: ${error.message}`,
          { cause: error },
        );
      }
    } finally {
      // Eliminăm timerul indiferent de rezultat.
      clearTimer(timer);
    }

    // Dublăm întârzierea înaintea fiecărei reîncercări.
    await sleep(50 * 2 ** (attempt - 1));
  }
}
