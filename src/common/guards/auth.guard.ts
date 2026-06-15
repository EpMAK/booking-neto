import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthenticatedRequest } from '../auth/authenticated-request.interface';
import { RequestUser } from '../auth/request-user.interface';

interface JwtPayload {
  sub: number;
  username: string;
  role: RequestUser['role'];
}

/** Guard проверяет JWT и поддерживает схемы Authorization: Bearer и Token. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Требуется авторизация.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      request.user = {
        id: payload.sub,
        username: payload.username,
        role: payload.role,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Недействительный токен.');
    }
  }

  private extractToken(request: Request): string | null {
    const header = request.headers.authorization;

    if (!header) {
      return null;
    }

    const [scheme, token] = header.split(' ');
    const normalizedScheme = scheme.toLowerCase();

    if ((normalizedScheme === 'bearer' || normalizedScheme === 'token') && token) {
      return token;
    }

    return null;
  }
}
