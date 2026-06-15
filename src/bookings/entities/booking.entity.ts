import {
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Workshop } from '../../workshops/entities/workshop.entity';

/** Бронирование пользователя на мастер-класс. */
@Entity('bookings')
@Unique(['user', 'workshop'])
export class Booking {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, (user) => user.bookings, {
    onDelete: 'CASCADE',
  })
  user: User;

  @ManyToOne(() => Workshop, (workshop) => workshop.bookings, {
    onDelete: 'CASCADE',
  })
  workshop: Workshop;

  @CreateDateColumn()
  createdAt: Date;
}
