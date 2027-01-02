import { UniqueConstraintError } from "sequelize";
import {
  BookingExistsError,
  BookingValidationError,
  EventNotFoundError,
  SoldOutError,
} from "./errors.js";

export async function bookSeats(
  { sequelize, Event, Booking, BookingAudit },
  {
    eventId,
    attendeeId,
    seats,
    afterBookingCreated = async () => {},
  }
) {
  // Validăm numărul de locuri înainte de deschiderea tranzacției.
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new BookingValidationError();
  }

  // Executăm toate operațiile într-o singură tranzacție gestionată.
  const result = await sequelize.transaction(async (transaction) => {
    // Căutăm evenimentul în baza de date.
    const event = await Event.findByPk(eventId, {
      transaction,
    });

    // Verificăm dacă evenimentul există.
    if (!event) {
      throw new EventNotFoundError();
    }

    // Verificăm dacă sunt suficiente locuri disponibile.
    if (event.availableSeats < seats) {
      throw new SoldOutError();
    }

    // Verificăm dacă participantul are deja o rezervare.
    const existingBooking = await Booking.findOne({
      where: {
        eventId,
        attendeeId,
      },
      transaction,
    });

    if (existingBooking) {
      throw new BookingExistsError();
    }

    // Scădem numărul de locuri și salvăm modificarea.
    event.availableSeats -= seats;

    await event.save({
      transaction,
    });

    // Creăm rezervarea în aceeași tranzacție.
    let booking;

    try {
      booking = await Booking.create(
        {
          eventId,
          attendeeId,
          seats,
        },
        {
          transaction,
        }
      );
    } catch (error) {
      // Tratăm încălcarea unicității rezervării.
      if (error instanceof UniqueConstraintError) {
        throw new BookingExistsError();
      }

      // Propagăm erorile neașteptate fără modificări.
      throw error;
    }

    // Permitem simularea unei erori după crearea rezervării.
    await afterBookingCreated({
      booking,
      transaction,
    });

    // Înregistrăm auditul în aceeași tranzacție.
    await BookingAudit.create(
  {
    bookingId: booking.id,
    eventId,
    attendeeId,
    seats,
    action: "created",
  },
  {
    transaction,
  }
);

    // Pregătim date simple, independente de instanțele Sequelize.
    return {
      booking: booking.toJSON(),
      event: event.toJSON(),
    };
  });

  // Returnăm rezultatul după finalizarea cu succes a tranzacției.
  return result;
}