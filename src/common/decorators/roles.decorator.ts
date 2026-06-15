import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../users/entities/user.entity';

export const ROLES_KEY = 'roles';

/** Декоратор указывает роли, которым разрешен доступ к обработчику. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
