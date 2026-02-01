import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { WaiterCallsPublicService } from './waiter-calls.public.service';

@ApiTags('Public - Waiter Calls')
@Controller('public/waiter-calls')
export class WaiterCallsPublicController {
  constructor(private readonly service: WaiterCallsPublicService) {}

  @Get('active')
  getActive(@Query('tableId') tableId: string) {
    return this.service.getActive(Number(tableId));
  }

  @Post()
  create(@Body() body: { tableId: number; reason?: string | null }) {
    return this.service.create(Number(body.tableId), body.reason ?? null);
  }
}
