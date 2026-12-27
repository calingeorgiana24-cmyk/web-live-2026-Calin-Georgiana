export async function loadDashboard({ fetchImpl = fetch, render }) {
  // Afișăm imediat starea de încărcare.
  render({ state: "loading" });

  async function fetchJson(path) {
    const response = await fetchImpl(path);

    if (!response.ok) {
      throw new Error(`request failed: ${path} (${response.status})`);
    }

    return response.json();
  }

  let model;

  try {
    // Pornim cele trei cereri în paralel.
    const [profile, tasks, notices] = await Promise.all([
      fetchJson("/data/profile.json"),
      fetchJson("/data/tasks.json"),
      fetchJson("/data/notices.json"),
    ]);

    // Construim modelul de succes.
    model = {
      state: "success",
      profile,
      openTaskCount: tasks.filter(
        (task) => task.status === "open",
      ).length,
      totalTaskCount: tasks.length,
      notices,
    };
  } catch (error) {
    // Tratăm erorile de rețea, HTTP și parsare JSON.
    model = {
      state: "error",
      message: error instanceof Error ? error.message : String(error),
    };
  }

  render(model);
  return model;
}