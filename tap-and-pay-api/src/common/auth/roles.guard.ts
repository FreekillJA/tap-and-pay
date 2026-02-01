import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly roles: string[]) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = req.user;

    if (!user?.role) throw new ForbiddenException('No role');
    if (!this.roles.includes(user.role)) throw new ForbiddenException('Forbidden');

    return true;
  }
}
