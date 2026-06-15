import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';

export interface SafeUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

/** Сервис пользователей скрывает работу с паролями и безопасным ответом API. */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { username } });
  }

  create(user: Partial<User>): Promise<User> {
    return this.usersRepository.save(this.usersRepository.create(user));
  }

  save(user: User): Promise<User> {
    return this.usersRepository.save(user);
  }

  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    };
  }
}
