import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { CreateWorkshopDto } from './dto/create-workshop.dto';
import { UpdateWorkshopDto } from './dto/update-workshop.dto';
import { Workshop } from './entities/workshop.entity';

export interface WorkshopResponse {
  id: number;
  title: string;
  description: string;
  startsAt: Date;
  capacity: number;
  availableSeats: number;
  createdBy: {
    id: number;
    username: string;
    email: string;
    role: string;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Сервис мастер-классов содержит бизнес-логику CRUD и подсчет мест. */
@Injectable()
export class WorkshopsService {
  constructor(
    @InjectRepository(Workshop)
    private readonly workshopsRepository: Repository<Workshop>,
  ) {}

  async findAll(): Promise<WorkshopResponse[]> {
    const { entities, raw } = await this.buildListQuery().getRawAndEntities();

    return entities.map((workshop, index) => {
      const bookedCount = Number(raw[index]?.bookedCount ?? 0);
      return this.toResponse(workshop, bookedCount);
    });
  }

  async findOne(id: number): Promise<WorkshopResponse> {
    const { entities, raw } = await this.buildListQuery()
      .where('workshop.id = :id', { id })
      .getRawAndEntities();

    const workshop = entities[0];

    if (!workshop) {
      throw new NotFoundException('Мастер-класс не найден.');
    }

    return this.toResponse(workshop, Number(raw[0]?.bookedCount ?? 0));
  }

  async create(
    dto: CreateWorkshopDto,
    createdById: number,
  ): Promise<WorkshopResponse> {
    const workshop = this.workshopsRepository.create({
      ...dto,
      startsAt: new Date(dto.startsAt),
      createdBy: { id: createdById } as User,
    });
    const savedWorkshop = await this.workshopsRepository.save(workshop);

    return this.findOne(savedWorkshop.id);
  }

  async update(
    id: number,
    dto: UpdateWorkshopDto,
  ): Promise<WorkshopResponse> {
    const workshop = await this.workshopsRepository.findOne({ where: { id } });

    if (!workshop) {
      throw new NotFoundException('Мастер-класс не найден.');
    }

    Object.assign(workshop, {
      ...dto,
      startsAt: dto.startsAt ? new Date(dto.startsAt) : workshop.startsAt,
    });

    await this.workshopsRepository.save(workshop);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const result = await this.workshopsRepository.delete(id);

    if (!result.affected) {
      throw new NotFoundException('Мастер-класс не найден.');
    }
  }

  private buildListQuery() {
    return this.workshopsRepository
      .createQueryBuilder('workshop')
      .leftJoinAndSelect('workshop.createdBy', 'createdBy')
      .leftJoin('workshop.bookings', 'booking')
      .addSelect('COUNT(booking.id)', 'bookedCount')
      .groupBy('workshop.id')
      .addGroupBy('createdBy.id')
      .orderBy('workshop.startsAt', 'ASC')
      .addOrderBy('workshop.id', 'ASC');
  }

  private toResponse(
    workshop: Workshop,
    bookedCount: number,
  ): WorkshopResponse {
    return {
      id: workshop.id,
      title: workshop.title,
      description: workshop.description,
      startsAt: workshop.startsAt,
      capacity: workshop.capacity,
      availableSeats: workshop.capacity - bookedCount,
      createdBy: workshop.createdBy
        ? {
            id: workshop.createdBy.id,
            username: workshop.createdBy.username,
            email: workshop.createdBy.email,
            role: workshop.createdBy.role,
          }
        : null,
      createdAt: workshop.createdAt,
      updatedAt: workshop.updatedAt,
    };
  }
}
