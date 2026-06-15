import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { Booking } from './bookings/entities/booking.entity';
import { BookingsModule } from './bookings/bookings.module';
import { User } from './users/entities/user.entity';
import { UsersModule } from './users/users.module';
import { Workshop } from './workshops/entities/workshop.entity';
import { WorkshopsModule } from './workshops/workshops.module';

/**
 * Корневой модуль приложения.
 * TypeORM использует SQL.js, поэтому проект работает без нативного SQLite.
 */
@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqljs',
      autoSave: true,
      location: process.env.SQLITE_NAME ?? 'data/db.sqlite',
      entities: [User, Workshop, Booking],
      synchronize: true,
    }),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'dev-only-workshop-booking-secret',
      signOptions: { expiresIn: '7d' },
    }),
    AuthModule,
    UsersModule,
    WorkshopsModule,
    BookingsModule,
  ],
})
export class AppModule {}
