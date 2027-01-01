import { DataTypes } from "sequelize";

export function defineReservation(sequelize) {
  return sequelize.define("Reservation", {
    // ID generat automat pentru fiecare rezervare.
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    // Cod obligatoriu, unic și normalizat.
    code: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,

      set(value) {
        this.setDataValue(
          "code",
          typeof value === "string" ? value.trim() : value
        );
      },

      validate: {
        // Acceptăm între 4 și 16 litere mari, cifre sau cratime.
        is: /^[A-Z0-9-]{4,16}$/,
      },
    },

    // Numele este obligatoriu și nu poate fi gol.
    guestName: {
      type: DataTypes.STRING,
      allowNull: false,

      set(value) {
        this.setDataValue(
          "guestName",
          typeof value === "string" ? value.trim() : value
        );
      },

      validate: {
        notEmpty: true,
      },
    },

    // Numărul locurilor trebuie să fie un întreg între 1 și 8.
    seats: {
      type: DataTypes.INTEGER,
      allowNull: false,

      validate: {
        isInt: true,
        min: 1,
        max: 8,
        validInteger(value) {
          if (!Number.isInteger(value)) {
            throw new Error("Numărul locurilor trebuie să fie întreg");
          }
        },
      },
    },
  });
}