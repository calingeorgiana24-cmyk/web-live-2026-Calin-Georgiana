import { DataTypes, UniqueConstraintError } from "sequelize";
import {
  ConferenceEntityNotFoundError,
  RegistrationExistsError,
} from "./errors.js";

export function defineConferenceModel(sequelize) {
  // Definim modelul conferinței.
  const Conference = sequelize.define("Conference", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  }, {
    timestamps: false,
  });

  // Definim sesiunile care aparțin unei conferințe.
  const Session = sequelize.define("Session", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    startsAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },

    conferenceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Conference,
        key: "id",
      },
      onDelete: "CASCADE",
    },
  }, {
    timestamps: false,
  });

  // Definim participanții la conferință.
  const Attendee = sequelize.define("Attendee", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  }, {
    timestamps: false,
  });

  // Definim tabelul de legătură dintre sesiuni și participanți.
  const Registration = sequelize.define("Registration", {
    // Cele două chei formează împreună cheia primară compusă.
    sessionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: Session,
        key: "id",
      },
      onDelete: "CASCADE",
    },

    attendeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: Attendee,
        key: "id",
      },
      onDelete: "CASCADE",
    },

    // Acceptăm numai tipurile de bilete permise.
    ticketType: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [["standard", "student", "speaker"]],
      },
    },

    // Data înscrierii este implicit momentul curent.
    registeredAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  }, {
    timestamps: false,
  });

  // O conferință poate avea mai multe sesiuni.
  Conference.hasMany(Session, {
    as: "sessions",
    foreignKey: "conferenceId",
    onDelete: "CASCADE",
  });

  // Fiecare sesiune aparține unei conferințe.
  Session.belongsTo(Conference, {
    as: "conference",
    foreignKey: "conferenceId",
    onDelete: "CASCADE",
  });

  // O sesiune poate avea mai mulți participanți.
  Session.belongsToMany(Attendee, {
  through: Registration,
  as: "attendees",
  foreignKey: "sessionId",
  otherKey: "attendeeId",
  onDelete: "CASCADE",
});
  // Un participant se poate înscrie la mai multe sesiuni.
  Attendee.belongsToMany(Session, {
    through: Registration,
    as: "sessions",
    foreignKey: "attendeeId",
    otherKey: "sessionId",
    onDelete: "CASCADE",
  });

  // Acces direct la înscrierile unei sesiuni.
  Session.hasMany(Registration, {
    as: "registrations",
    foreignKey: "sessionId",
    onDelete: "CASCADE",
  });

  // Acces direct la înscrierile unui participant.
  Attendee.hasMany(Registration, {
    as: "registrations",
    foreignKey: "attendeeId",
    onDelete: "CASCADE",
  });

  return {
    Conference,
    Session,
    Attendee,
    Registration,
  };
}

// Listăm sesiunile și participanții printr-o singură interogare.
export async function listSessionsWithRegistrations(
  models,
  { conferenceId }
) {
  const { Session, Attendee } = models;

  const sessions = await Session.findAll({
    where: {
      conferenceId,
    },

    // Includem numai câmpurile necesare ale sesiunii.
    attributes: ["id", "title", "startsAt", "conferenceId"],

    // Încărcăm participanții împreună cu datele înscrierii.
    include: [
      {
        model: Attendee,
        as: "attendees",
        attributes: ["id", "email"],
        required: false,

        through: {
          attributes: ["ticketType", "registeredAt"],
        },
      },
    ],

    // Ordonăm determinist sesiunile și participanții.
    order: [
      ["startsAt", "ASC"],
      ["id", "ASC"],
      [{ model: Attendee, as: "attendees" }, "id", "ASC"],
    ],
  });

  return sessions;
}

// Înregistrăm un participant la o sesiune.
export async function registerAttendee(
  models,
  { sessionId, attendeeId, ticketType }
) {
  const { Session, Attendee, Registration } = models;

  // Verificăm existența sesiunii.
  const session = await Session.findByPk(sessionId, {
    attributes: ["id"],
  });

  if (!session) {
    throw new ConferenceEntityNotFoundError("session");
  }

  // Verificăm existența participantului.
  const attendee = await Attendee.findByPk(attendeeId, {
    attributes: ["id"],
  });

  if (!attendee) {
    throw new ConferenceEntityNotFoundError("attendee");
  }

  try {
    // Așteptăm salvarea înscrierii în baza de date.
    const registration = await Registration.create({
      sessionId: session.id,
      attendeeId: attendee.id,
      ticketType,
    });

    // Returnăm date simple, independente de instanța Sequelize.
    return registration.toJSON();
  } catch (error) {
    // Transformăm încălcarea unicității în eroarea aplicației.
    if (error instanceof UniqueConstraintError) {
      throw new RegistrationExistsError();
    }

    // Propagăm erorile neașteptate fără modificări.
    throw error;
  }
}