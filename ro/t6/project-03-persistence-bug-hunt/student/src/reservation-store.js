import { UniqueConstraintError, ValidationError } from "sequelize";
import {
  PersistenceConflictError,
  PersistenceValidationError,
} from "./errors.js";

export async function createReservation(Reservation, input) {
  try {
    // Așteptăm finalizarea salvării în baza de date.
    const reservation = await Reservation.create(input);

    // Returnăm un obiect simplu, independent de instanța Sequelize.
    return reservation.toJSON();
  } catch (error) {
    // Tratăm separat codurile de rezervare duplicate.
    if (error instanceof UniqueConstraintError) {
      throw new PersistenceConflictError();
    }

    // Tratăm datele care nu respectă restricțiile modelului.
    if (error instanceof ValidationError) {
      throw new PersistenceValidationError();
    }

    // Propagăm erorile neașteptate fără să le modificăm.
    throw error;
  }
}