import { Request } from 'express';
import { RequestUser } from './request-user.interface';

/** Request Express с авторизованным пользователем. */
export interface AuthenticatedRequest extends Request {
  user: RequestUser;
}
