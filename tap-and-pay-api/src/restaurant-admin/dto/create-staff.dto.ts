import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';

export class CreateStaffDto {
  @ApiProperty({ example: "1" })
  @IsString()
  restaurantId!: string;

  @ApiProperty({ example: "Elvin Aliyev" })
  @IsString()
  fullName!: string;

  @ApiProperty({ example: "WAITER", enum: ["WAITER", "KITCHEN", "MANAGER"] })
  @IsString()
  @IsIn(['WAITER', 'KITCHEN', 'MANAGER'])
  role!: 'WAITER' | 'KITCHEN' | 'MANAGER';

  @ApiProperty({ example: "1234", description: "4-digit PIN" })
  @IsString()
  @MinLength(4)
  pin!: string;
}
