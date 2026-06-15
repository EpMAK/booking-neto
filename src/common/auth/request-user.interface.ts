import { UserRole } from '../../users/entities/user.entity';

/** Пользователь, извлеченный из JWT и помещенный в request. */
export interface RequestUser {
  id: number;
  username: string;
  role: UserRole;
}
