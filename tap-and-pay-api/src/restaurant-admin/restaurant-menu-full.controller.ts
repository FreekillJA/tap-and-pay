import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RestaurantMenuFullService } from './restaurant-menu-full.service';

@ApiTags('Restaurant Menu')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/menu')
export class RestaurantMenuFullController {
  constructor(private readonly service: RestaurantMenuFullService) {}

  @Get('full')
  full(@CurrentUser() user: any) {
    return this.service.getFull(user.restaurantId);
  }
}
