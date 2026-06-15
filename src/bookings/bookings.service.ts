import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Workshop } from '../workshops/entities/workshop.entity';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Booking } from './entities/booking.entity';

export interface BookingResponse {
  id: number;
  workshop: {
    id: number;
    title: string;
    description: string;
    startsAt: Date;
    capacity: number;
  };
  createdAt: Date;
}

/** Сервис бронирований проверяет владельца, вместимость и дубли. */
@Injectable()
export class BookingsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    @InjectRepository(Workshop)
    private readonly workshopsRepository: Repository<Workshop>,
  ) {}

  async findMine(userId: number): Promise<BookingResponse[]> {
    const bookings = await this.bookingsRepository.find({
      where: { user: { id: userId } },
      relations: { workshop: true },
      order: { createdAt: 'DESC', id: 'ASC' },
    });

    return bookings.map((booking) => this.toResponse(booking));
  }

  async findOne(id: number, userId: number): Promise<BookingResponse> {
    const booking = await this.bookingsRepository.findOne({
      where: { id, user: { id: userId } },
      relations: { workshop: true },
    });

    if (!booking) {
      throw new NotFoundException('Бронирование не найдено.');
    }

    return this.toResponse(booking);
  }

  async create(
    dto: CreateBookingDto,
    userId: number,
  ): Promise<BookingResponse> {
    return this.dataSource.transaction(async (manager) => {
      const workshop = await manager.findOne(Workshop, {
        where: { id: dto.workshopId },
      });

      if (!workshop) {
        throw new NotFoundException('Мастер-класс не найден.');
      }

      if (workshop.startsAt.getTime() <= Date.now()) {
        throw new BadRequestException(
          'Нельзя забронировать мастер-класс, который уже начался.',
        );
      }

      const existingBooking = await manager.findOne(Booking, {
        where: {
          user: { id: userId },
          workshop: { id: workshop.id },
        },
      });

      if (existingBooking) {
        throw new BadRequestException(
          'Вы уже забронировали этот мастер-класс.',
        );
      }

      const bookedCount = await manager.count(Booking, {
        where: { workshop: { id: workshop.id } },
      });

      if (bookedCount >= workshop.capacity) {
        throw new BadRequestException('На мастер-класс нет свободных мест.');
      }

      const booking = manager.create(Booking, {
        user: { id: userId } as User,
        workshop,
      });
      const savedBooking = await manager.save(booking);

      return this.toResponse({ ...savedBooking, workshop });
    });
  }

  async remove(id: number, userId: number): Promise<void> {
    const booking = await this.bookingsRepository.findOne({
      where: { id, user: { id: userId } },
    });

    if (!booking) {
      throw new NotFoundException('Бронирование не найдено.');
    }

    await this.bookingsRepository.remove(booking);
  }

  private toResponse(booking: Booking): BookingResponse {
    return {
      id: booking.id,
      workshop: {
        id: booking.workshop.id,
        title: booking.workshop.title,
        description: booking.workshop.description,
        startsAt: booking.workshop.startsAt,
        capacity: booking.workshop.capacity,
      },
      createdAt: booking.createdAt,
    };
  }
}
