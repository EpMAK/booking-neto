import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';
import { Workshop } from '../../workshops/entities/workshop.entity';

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

/** Пользователь системы с ролью для авторизации операций. */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column({ default: '' })
  email: string;

  @Column()
  passwordHash: string;

  @Column({
    type: 'varchar',
    default: UserRole.USER,
  })
  role: UserRole;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Workshop, (workshop) => workshop.createdBy)
  createdWorkshops: Workshop[];

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Booking[];
}
