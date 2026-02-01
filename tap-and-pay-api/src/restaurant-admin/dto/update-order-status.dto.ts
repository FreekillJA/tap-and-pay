import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class UpdateOrderStatusDto {
  @ApiProperty({
    example: 'IN_PROGRESS',
    enum: ['NEW', 'OPEN', 'SUBMITTED', 'IN_PROGRESS', 'DONE', 'CANCELED', 'CLOSED'],
  })
  @IsString()
  @IsIn(['NEW', 'OPEN', 'SUBMITTED', 'IN_PROGRESS', 'DONE', 'CANCELED', 'CLOSED'])
  status: 'NEW' | 'OPEN' | 'SUBMITTED' | 'IN_PROGRESS' | 'DONE' | 'CANCELED' | 'CLOSED';
}
