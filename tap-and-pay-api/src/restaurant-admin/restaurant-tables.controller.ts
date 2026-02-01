import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RestaurantAuthGuard } from '../common/guards/restaurant-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RestaurantTablesService } from './restaurant-tables.service';
import { CreateTableDto } from './dto/create-table.dto';

@ApiTags('Restaurant Tables')
@ApiBearerAuth()
@UseGuards(RestaurantAuthGuard)
@Controller('restaurant/tables')
export class RestaurantTablesController {
  constructor(private readonly service: RestaurantTablesService) {}

  @Get()
  list(@CurrentUser() user: any) {
    return this.service.list(user.restaurantId);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateTableDto) {
    return this.service.create(user.restaurantId, dto);
  }
}
