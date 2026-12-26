export function transformTasks(tasks, options = {}) {
  if (!Array.isArray(tasks)) {
    throw new TypeError('tasks trebuie să fie un tablou');
  }

  const { owner = null, minimumEstimate = 0 } = options;


  const selectedTasks = tasks
    .filter(task =>
      task.status === 'open' &&
      task.estimate >= minimumEstimate &&
      (owner === null || task.owner === owner)
    )
    .map(task => ({
      id: task.id,
      title: task.title.trim(),
      owner: task.owner,
      estimate: task.estimate,
    }))
    .sort((a, b) =>
      b.estimate - a.estimate || a.id.localeCompare(b.id)
    );

  const totalEstimate = selectedTasks.reduce(
    (sum, task) => sum + task.estimate,
    0
  );

  const owners = [...new Set(
    selectedTasks.map(task => task.owner)
  )].sort();

  return {
    tasks: selectedTasks,
    count: selectedTasks.length,
    totalEstimate,
    owners,
  };
}