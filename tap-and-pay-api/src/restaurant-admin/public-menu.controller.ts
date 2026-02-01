import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicMenuService } from './public-menu.service';

@ApiTags('Public - Menu')
@Controller('public/menu')
export class PublicMenuController {
  constructor(private readonly service: PublicMenuService) {}

  // старый формат оставляем (чтобы ничего не сломать)
  @Get()
  getMenu(@Query('tableId') tableId: string) {
    return this.service.getMenuByTable(Number(tableId));
  }

  // новый нормальный формат (удобно для QR/роутинга)
  @Get('by-table/:tableId')
  getMenuByTable(@Param('tableId') tableId: string) {
    return this.service.getMenuByTable(Number(tableId));
  }
}
