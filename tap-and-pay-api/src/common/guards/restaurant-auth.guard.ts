import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

type StaffJwtPayload = {
  sub: string;
  role: string;
  restaurantId: string;
  iat: number;
  exp: number;
};

@Injectable()
export class RestaurantAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const auth = req.headers['authorization'] as string | undefined;

    if (!auth?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token');
    }

    const token = auth.slice('Bearer '.length).trim();

    try {
      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET as string,
      ) as StaffJwtPayload;

      // минимальная валидация payload
      if (!payload?.sub || !payload?.restaurantId || !payload?.role) {
        throw new UnauthorizedException('Invalid token payload');
      }

      req.user = payload;
      return true;
    } catch (e) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
