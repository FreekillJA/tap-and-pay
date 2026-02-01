import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './order.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';

type PaymentInsertRow = {
  id: string;
  status: string;
  amount: string;
  payment_method: string;
  transaction_id: string | null;
};

@Injectable()
export class PublicPaymentsService {
  constructor(
    @InjectRepository(Order) private readonly ordersRepo: Repository<Order>,
  ) {}

  async pay(dto: CreatePaymentDto) {
    const order = await this.ordersRepo.findOne({
      where: { id: String(dto.orderId) as any },
    });
    if (!order) throw new NotFoundException('Order not found');

    // 1) Оплачивать можно только DONE
    if (order.status !== 'DONE') {
      throw new BadRequestException(`Order must be DONE to pay. Current: ${order.status}`);
    }

    // 2) amount берём только из order.totalAmount (источник истины)
    const amount = order.totalAmount;

    // 3) создаём payment запись (через SQL, потому что у тебя payments entity может не быть)
    const rows = await this.ordersRepo.manager.query(
      `insert into itba.payments (order_id, amount, status, payment_method, transaction_id)
       values ($1, $2, 'SUCCESS', $3, $4)
       returning id::text, status, amount::text, payment_method, transaction_id`,
      [order.id, amount, dto.method ?? 'CARD', `FAKE_${Date.now()}`],
    );

    const payment = (rows?.[0] as PaymentInsertRow | undefined);
    if (!payment) throw new BadRequestException('Payment creation failed');

    // 4) закрываем заказ
    order.status = 'CLOSED';
    order.closedAt = new Date();
    await this.ordersRepo.save(order);

    return {
      orderId: order.id,
      orderStatus: order.status,
      payment,
    };
  }
}
