import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RestaurantDashboardService } from './restaurant-dashboard.service';

@ApiTags('Restaurant Dashboard')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/dashboard')
export class RestaurantDashboardController {
  constructor(private readonly service: RestaurantDashboardService) {}

  @Get()
  get(@CurrentUser() user: any) {
    return this.service.get(String(user.restaurantId));
  }

  @Get('tables')
  listTables(@CurrentUser() user: any) {
    return this.service.listTablesWithActiveOrders(String(user.restaurantId));
  }
}
