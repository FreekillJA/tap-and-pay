import { Controller, Get, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { WaiterCallsService } from './waiter-calls.service';

@ApiTags('Restaurant - Waiter Calls')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/waiter-calls')
export class WaiterCallsController {
  constructor(private readonly service: WaiterCallsService) {}

  /**
   * Один эндпоинт как в kitchen:
   * /active?status=NEW
   * /active?status=IN_PROGRESS
   */
  @Get('active')
  getByStatus(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.service.listByStatus(user.restaurantId, status);
  }

  @Patch(':id/in-progress')
  inProgress(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.markInProgress(Number(id), user.sub);
  }

  @Patch(':id/done')
  done(@Param('id') id: string) {
    return this.service.close(Number(id), 'DONE');
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.service.close(Number(id), 'CANCELED');
  }
}
