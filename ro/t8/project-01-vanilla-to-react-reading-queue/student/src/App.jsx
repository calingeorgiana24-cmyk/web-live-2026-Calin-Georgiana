import React, { useEffect, useState } from "react";

// Cheia utilizată pentru stocarea locală.
const storageKey = "reading-queue";

// Verificăm dacă o carte stocată are structura corectă.
function isValidItem(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.id.trim() !== "" &&
    typeof item.title === "string" &&
    item.title.trim() !== "" &&
    typeof item.read === "boolean"
  );
}

// Încărcăm cărțile salvate în stocarea locală.
function loadItems(storage, initialItems) {
  try {
    const stored = storage.getItem(storageKey);
    const parsed = JSON.parse(stored);

    if (Array.isArray(parsed) && parsed.every(isValidItem)) {
      return parsed;
    }
  } catch {
    // Dacă JSON-ul este invalid, folosim datele inițiale.
  }

  return initialItems;
}

// Formularul gestionează local titlul introdus.
function QueueForm({ onAdd }) {
  const [title, setTitle] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    // Eliminăm spațiile de la început și sfârșit.
    const trimmedTitle = title.trim();

    // Ignorăm titlurile goale.
    if (!trimmedTitle) {
      return;
    }

    onAdd(trimmedTitle);

    // Golim câmpul după adăugare.
    setTitle("");
  }

  return (
    <form className="row" onSubmit={handleSubmit}>
      <label>
        Titlul cărții
        <input
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <button type="submit">
        Adaugă cartea
      </button>
    </form>
  );
}

// Componenta afișează filtrele și numărul cărților.
function QueueFilter({ filter, items, onFilterChange }) {
  const total = items.length;
  const read = items.filter((item) => item.read).length;
  const remaining = total - read;

  return (
    <div className="filters" aria-label="Filtre de lectură">
      <button
        type="button"
        aria-pressed={filter === "all"}
        onClick={() => onFilterChange("all")}
      >
        Toate ({total})
      </button>

      <button
        type="button"
        aria-pressed={filter === "remaining"}
        onClick={() => onFilterChange("remaining")}
      >
        Rămase ({remaining})
      </button>

      <button
        type="button"
        aria-pressed={filter === "read"}
        onClick={() => onFilterChange("read")}
      >
        Citite ({read})
      </button>
    </div>
  );
}

// Componenta reprezintă o singură carte.
function QueueItem({ item, onToggle, onRemove }) {
  return (
    <li>
      <label>
        <input
          type="checkbox"
          checked={item.read}
          onChange={() => onToggle(item.id)}
        />

        <span className={item.read ? "read" : ""}>
          {item.title}
        </span>
      </label>

      <button
        type="button"
        onClick={() => onRemove(item.id)}
      >
        Elimină {item.title}
      </button>
    </li>
  );
}

// Componenta afișează lista cărților vizibile.
function QueueList({ items, onToggle, onRemove }) {
  // Afișăm un mesaj când filtrul nu are rezultate.
  if (items.length === 0) {
    return (
      <p role="status">
        Nu există cărți în această vedere.
      </p>
    );
  }

  return (
    <ul>
      {items.map((item) => (
        <QueueItem
          key={item.id}
          item={item}
          onToggle={onToggle}
          onRemove={onRemove}
        />
      ))}
    </ul>
  );
}

// Componenta principală gestionează cărțile și filtrul activ.
export default function ReadingQueue({
  storage,
  initialItems,
  createItemId,
}) {
  // Inițializăm lista folosind datele salvate.
  const [items, setItems] = useState(() =>
    loadItems(storage, initialItems)
  );

  // Inițial afișăm toate cărțile.
  const [filter, setFilter] = useState("all");

  // Salvăm lista completă la montare și la modificarea ei.
   useEffect(() => {
    storage.setItem(storageKey, JSON.stringify(items));
   }, [items, storage]);

  // Adăugăm o carte fără modificarea tabloului existent.
  function addItem(title) {
    const generatedId = createItemId();
    let id = generatedId;
    let suffix = 1;

    // Evităm ID-urile duplicate după reîncărcarea paginii.
    while (items.some((item) => item.id === id)) {
      id = `${generatedId}-${suffix}`;
      suffix += 1;
    }

    const newItem = {
      id,
      title,
      read: false,
    };

    setItems((previousItems) => [
      ...previousItems,
      newItem,
    ]);
  }

  // Schimbăm starea de citire a cărții selectate.
  function toggleItem(id) {
    setItems((previousItems) =>
      previousItems.map((item) =>
        item.id === id
          ? { ...item, read: !item.read }
          : item
      )
    );
  }

  // Eliminăm cartea identificată prin ID.
  function removeItem(id) {
    setItems((previousItems) =>
      previousItems.filter((item) => item.id !== id)
    );
  }

  // Calculăm cărțile vizibile în funcție de filtrul activ.
  const visibleItems = items.filter((item) => {
    if (filter === "remaining") {
      return !item.read;
    }

    if (filter === "read") {
      return item.read;
    }

    return true;
  });

  // Construim interfața folosind componentele React.
  return (
    <main>
      <h1>Coada de lectură</h1>

      <QueueForm onAdd={addItem} />

      <QueueFilter
        filter={filter}
        items={items}
        onFilterChange={setFilter}
      />

      <div className="list">
        <QueueList
          items={visibleItems}
          onToggle={toggleItem}
          onRemove={removeItem}
        />
      </div>
    </main>
  );
}