import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

/**
 * Создает администратора для локальной разработки, если заданы env-переменные.
 * В production эти переменные можно не задавать и управлять ролями отдельно.
 */
@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  constructor(private readonly usersService: UsersService) {}

  async onApplicationBootstrap(): Promise<void> {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;
    const email = process.env.ADMIN_EMAIL ?? '';

    if (!username || !password) {
      return;
    }

    const existingUser = await this.usersService.findByUsername(username);

    if (existingUser) {
      existingUser.role = UserRole.ADMIN;
      await this.usersService.save(existingUser);
      return;
    }

    await this.usersService.create({
      username,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: UserRole.ADMIN,
    });
  }
}
