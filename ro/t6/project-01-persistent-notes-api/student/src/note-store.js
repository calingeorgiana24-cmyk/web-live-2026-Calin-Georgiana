import { Sequelize, DataTypes } from "sequelize";

export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };

  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

export function createNoteStore({ storage, logging = false }) {
  // Creăm conexiunea la baza de date SQLite.
  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging,
  });

  // Definim modelul unei notițe.
  const Note = sequelize.define(
    "Note",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      title: {
        type: DataTypes.STRING,
        allowNull: false,

        set(value) {
          this.setDataValue(
            "title",
            typeof value === "string" ? value.trim() : value,
          );
        },

        validate: {
          notEmpty: true,
        },
      },

      body: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },

      archived: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      timestamps: true,
    },
  );

  // Transformăm instanțele Sequelize în obiecte simple.
  function toPlain(note) {
    return note === null ? null : note.toJSON();
  }

  return {
    Note,

    // Inițializăm schema și populăm doar tabelul gol.
    async initialize({ reset = false, seed = [] } = {}) {
      if (reset === true) {
        await sequelize.sync({ force: true });
      } else {
        await sequelize.sync();
      }

      const count = await Note.count();

      if (count === 0 && seed.length > 0) {
        await Note.bulkCreate(
          seed.map((note) => ({ ...note })),
          { validate: true },
        );
      }
    },

    // Listăm notițele în ordine crescătoare după ID.
    async list() {
      const notes = await Note.findAll({
        order: [["id", "ASC"]],
      });

      return notes.map(toPlain);
    },

    // Căutăm o notiță după ID.
    async findById(id) {
      const note = await Note.findByPk(id);

      return toPlain(note);
    },

    // Salvăm notița înainte de returnarea rezultatului.
    async create({ title, body = "", archived = false }) {
      const note = await Note.create({
        title,
        body,
        archived,
      });

      return toPlain(note);
    },

    // Actualizăm doar câmpurile furnizate.
    async update(id, changes) {
      const note = await Note.findByPk(id);

      if (note === null) {
        return null;
      }

      const values = {};

      for (const field of ["title", "body", "archived"]) {
        if (Object.hasOwn(changes, field)) {
          values[field] = changes[field];
        }
      }

      await note.update(values);

      return toPlain(note);
    },

    // Returnăm true doar dacă a fost șters un rând.
    async remove(id) {
      const deleted = await Note.destroy({
        where: { id },
      });

      return deleted === 1;
    },

    // Închidem conexiunea la baza de date.
    async close() {
      await sequelize.close();
    },
  };
}