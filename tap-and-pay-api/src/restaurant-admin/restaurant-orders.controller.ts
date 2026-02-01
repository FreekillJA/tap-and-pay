import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RestaurantOrdersService } from './restaurant-orders.service';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@ApiTags('Restaurant - Orders')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/orders')
export class RestaurantOrdersController {
  constructor(private readonly service: RestaurantOrdersService) {}

  @Get()
  list(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.service.list(user.restaurantId, status);
  }

  @Get(':orderId')
  get(@CurrentUser() user: any, @Param('orderId') orderId: string) {
    return this.service.get(user.restaurantId, orderId);
  }

  @Patch(':orderId/status')
  updateStatus(
    @CurrentUser() user: any,
    @Param('orderId') orderId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.service.updateStatus(user.restaurantId, orderId, dto);
  }
}
