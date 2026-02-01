import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';

export function RequireRoles(...roles: string[]) {
  return applyDecorators(
    UseGuards(AuthGuard),
    UseGuards(new RolesGuard(roles)),
  );
}
