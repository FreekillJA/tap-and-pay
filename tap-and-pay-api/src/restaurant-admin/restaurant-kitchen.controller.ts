import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

import { RestaurantKitchenService } from './restaurant-kitchen.service';
import { KitchenUpdateOrderStatusDto } from './dto/kitchen-update-order-status.dto';

@ApiTags('Restaurant - Kitchen')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/kitchen')
export class RestaurantKitchenController {
  constructor(private readonly service: RestaurantKitchenService) {}

  // GET /restaurant/kitchen/orders?status=SUBMITTED
  @Get('orders')
  list(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.service.list(user.restaurantId, status);
  }

  // GET /restaurant/kitchen/orders/:id
  @Get('orders/:id')
  get(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.get(user.restaurantId, id);
  }

  // PATCH /restaurant/kitchen/orders/:id/status  { status: IN_PROGRESS | DONE }
  @Patch('orders/:id/status')
  updateStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: KitchenUpdateOrderStatusDto,
  ) {
    return this.service.updateStatus(user.restaurantId, id, dto.status);
  }
}
