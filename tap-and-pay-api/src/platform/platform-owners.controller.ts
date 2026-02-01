import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../common/auth/require-roles';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { PlatformOwnersService } from './platform-owners.service';

@ApiTags('Platform Owners')
@ApiBearerAuth()
@Controller('platform/owners')
@RequireRoles('PLATFORM_ADMIN')
export class PlatformOwnersController {
  constructor(private readonly service: PlatformOwnersService) {}

  @Post()
  create(@Body() dto: CreateOwnerDto) {
    return this.service.create(dto);
  }

  @Get()
  list() {
    return this.service.list();
  }
}
