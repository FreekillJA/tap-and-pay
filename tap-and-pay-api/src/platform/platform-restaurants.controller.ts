import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../common/auth/require-roles';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { PlatformRestaurantsService } from './platform-restaurants.service';

@ApiTags('Platform Restaurants')
@ApiBearerAuth()
@Controller('platform/restaurants')
@RequireRoles('PLATFORM_ADMIN')
export class PlatformRestaurantsController {
  constructor(private readonly service: PlatformRestaurantsService) {}

  @Post()
  create(@Body() dto: CreateRestaurantDto) {
    return this.service.create(dto);
  }

  @Get()
  list() {
    return this.service.list();
  }
}
