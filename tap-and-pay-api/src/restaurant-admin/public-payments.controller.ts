import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PublicPaymentsService } from './public-payments.service';

@ApiTags('Public - Payments (Fake)')
@Controller('public/payments')
export class PublicPaymentsController {
  constructor(private readonly service: PublicPaymentsService) {}

  @Post()
  pay(@Body() dto: CreatePaymentDto) {
    return this.service.pay(dto);
  }
}
