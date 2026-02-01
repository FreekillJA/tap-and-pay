import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../common/auth/require-roles';
import { CreateStaffDto } from './dto/create-staff.dto';
import { StaffLoginDto } from './dto/staff-login.dto';
import { RestaurantStaffService } from './restaurant-staff.service';

@ApiTags('Restaurant Staff')
@Controller()
export class RestaurantStaffController {
  constructor(private readonly service: RestaurantStaffService) {}

  // Доступно только платформенному админу (он создаёт staff для ресторана)
  @ApiBearerAuth()
  @RequireRoles('PLATFORM_ADMIN')
  @Post('platform/staff')
  create(@Body() dto: CreateStaffDto) {
    return this.service.create(dto);
  }

  // Список staff — только платформенный админ (пока)
  @ApiBearerAuth()
  @RequireRoles('PLATFORM_ADMIN')
  @Get('platform/staff')
  list(@Query('restaurantId') restaurantId: string) {
    return this.service.list(restaurantId);
  }

  // Логин staff по PIN — публичный endpoint (без Bearer)
  @Post('auth/staff/login')
  login(@Body() dto: StaffLoginDto) {
    return this.service.login(dto.restaurantId, dto.pin);
  }
}
