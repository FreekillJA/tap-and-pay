import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Restaurant Auth')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/me')
export class RestaurantMeController {
  @Get()
  me(@CurrentUser() user: any) {
    // user = payload из JWT (sub, role, restaurantId, iat, exp)
    return {
      sub: user.sub,
      role: user.role,
      restaurantId: user.restaurantId,
    };
  }
}
