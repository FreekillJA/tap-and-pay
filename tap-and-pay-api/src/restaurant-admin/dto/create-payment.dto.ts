import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';

export class CreatePaymentDto {
  @ApiProperty({ example: 101 })
  @IsInt()
  orderId: number;

  // для MVP достаточно CARD
  @ApiProperty({ example: 'CARD', enum: ['CARD'] })
  @IsIn(['CARD'])
  method: 'CARD';

  // можно не передавать, но если передаёшь — валидируем
  @ApiProperty({ example: 25.5, required: false })
  @Min(0)
  amount?: number;
}
