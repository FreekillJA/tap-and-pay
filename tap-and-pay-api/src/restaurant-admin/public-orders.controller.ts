import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicOrdersService } from './public-orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AddOrderItemDto } from './dto/add-order-item.dto';

@ApiTags('Public - Orders')
@Controller('public/orders')
export class PublicOrdersController {
  constructor(private readonly service: PublicOrdersService) {}

  @Post()
  create(@Body() dto: CreateOrderDto) {
    return this.service.create(dto);
  }

  @Post(':orderId/items')
  addItem(@Param('orderId') orderId: string, @Body() dto: AddOrderItemDto) {
    return this.service.addItem(orderId, dto);
  }

  @Patch(':orderId/submit')
  submit(@Param('orderId') orderId: string) {
    return this.service.submit(orderId);
  }

  @Get(':orderId')
  get(@Param('orderId') orderId: string) {
    return this.service.get(orderId);
  }

  @Delete(':orderId/items/:menuItemId')
  removeOne(@Param('orderId') orderId: string, @Param('menuItemId') menuItemId: string) {
    return this.service.removeOne(orderId, Number(menuItemId));
  }
}
